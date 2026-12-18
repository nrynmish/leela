"""The team calendar.

Who sees an event depends on its audience: everyone, one department, or
leads (heads and admins). Admins see and manage everything. Heads add
events for everyone, for leads, or for their own department, and change
only the events they created. Members read the calendar.
"""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.enums import UserRole
from app.db.database import get_db
from app.models.event import Event
from app.models.user import User
from app.schemas.event import EventCreate, EventResponse, EventUpdate


router = APIRouter(prefix="/events", tags=["Events"])


def visible_to(user: User):
    """SQL condition for the events `user` may see."""
    if user.role == UserRole.ADMIN:
        return True
    conditions = [
        Event.audience == "everyone",
        and_(Event.audience == "department", Event.department == user.department),
        Event.created_by == user.id,
    ]
    if user.role == UserRole.HEAD:
        conditions.append(Event.audience == "leads")
    return or_(*conditions)


def can_see(user: User, event: Event) -> bool:
    if user.role == UserRole.ADMIN or event.created_by == user.id:
        return True
    if event.audience == "everyone":
        return True
    if event.audience == "department":
        return event.department == user.department
    return user.role == UserRole.HEAD


def check_audience(user: User, audience: str, department: str | None) -> None:
    """Heads may only target their own department."""
    if user.role == UserRole.ADMIN:
        return
    if user.role != UserRole.HEAD:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only heads and admins add events")
    if audience == "department" and department != user.department:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Heads can add department events only for their own department",
        )


def get_owned_event(event_id: int, user: User, db: Session) -> Event:
    event = db.get(Event, event_id)
    if not event or not can_see(user, event):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Event not found")
    if user.role != UserRole.ADMIN and not (
        user.role == UserRole.HEAD and event.created_by == user.id
    ):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can't change this event")
    return event


@router.get("", response_model=list[EventResponse])
def list_events(
    start: datetime | None = Query(default=None, description="Events ending after this"),
    end: datetime | None = Query(default=None, description="Events starting before this"),
    category: list[str] | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Event).where(visible_to(current_user))
    if end is not None:
        query = query.where(Event.starts_at < end)
    if start is not None:
        query = query.where(
            or_(Event.ends_at >= start, and_(Event.ends_at.is_(None), Event.starts_at >= start))
        )
    if category:
        query = query.where(Event.category.in_(category))
    return db.scalars(query.order_by(Event.starts_at, Event.id)).all()


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    check_audience(current_user, payload.audience, payload.department)
    event = Event(**payload.model_dump(), created_by=current_user.id)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.patch("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    event = get_owned_event(event_id, current_user, db)
    updates = payload.model_dump(exclude_unset=True)

    audience = updates.get("audience", event.audience)
    department = updates.get("department", event.department)
    if audience == "department" and not department:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "department is required for a department event"
        )
    if audience != "department":
        updates["department"] = None
        department = None
    check_audience(current_user, audience, department)

    starts_at = updates.get("starts_at", event.starts_at)
    ends_at = updates.get("ends_at", event.ends_at)
    if ends_at is not None and ends_at < starts_at:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "ends_at must not be before starts_at"
        )

    for field, value in updates.items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    event = get_owned_event(event_id, current_user, db)
    db.delete(event)
    db.commit()
