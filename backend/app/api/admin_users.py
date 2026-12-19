import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.core.enums import UserRole, UserStatus
from app.db.database import get_db
from app.models.project import Project
from app.models.refresh_token import RefreshToken
from app.models.ticket import Ticket, TicketAssignee, TicketDeadlineHistory
from app.models.event import Event
from app.models.user import User
from app.schemas.admin import UserDepartmentUpdate, UserRoleUpdate
from app.schemas.user import AdminUserResponse, TemporaryPasswordResponse, UserResponse
from app.services import sessions
from app.services.security import hash_password

router = APIRouter(
    prefix="/admin/users",
    tags=["Admin Users"],
)


def can_update_department(
    current_user: User,
    target_user: User,
) -> bool:
    if current_user.role == UserRole.ADMIN:
        return target_user.role in (
            UserRole.MEMBER,
            UserRole.HEAD,
        )

    if current_user.role == UserRole.HEAD:
        return target_user.role == UserRole.MEMBER

    return False


def can_reset_password(current_user: User, target_user: User) -> bool:
    """Admins reset anyone else; heads reset members of their department."""
    if target_user.id == current_user.id:
        return False

    if current_user.role == UserRole.ADMIN:
        return True

    return (
        current_user.role == UserRole.HEAD
        and target_user.role == UserRole.MEMBER
        and target_user.department == current_user.department
    )


# No 0/O or 1/l/I, so it can be read out or typed from a phone.
_TEMP_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"


def temporary_password() -> str:
    groups = (
        "".join(secrets.choice(_TEMP_ALPHABET) for _ in range(4))
        for _ in range(3)
    )
    return "-".join(groups)


@router.get(
    "",
    response_model=list[AdminUserResponse],
)
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMIN, UserRole.HEAD)
    ),
):
    return db.scalars(
        select(User).order_by(User.id.asc())
    ).all()


@router.patch(
    "/{user_id}/department",
    response_model=UserResponse,
)
def update_user_department(
    user_id: int,
    payload: UserDepartmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMIN, UserRole.HEAD)
    ),
):
    user = db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not can_update_department(current_user, user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update this user's department",
        )

    department = payload.department.strip()

    if not department:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Department is required",
        )

    if user.role == UserRole.HEAD and not department:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Department is required for a Head",
        )

    user.department = department

    db.commit()
    db.refresh(user)

    return user


@router.patch(
    "/{user_id}/role",
    response_model=UserResponse,
)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMIN)
    ),
):
    user = db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Do not allow an admin to accidentally remove
    # their own administrative access.
    if (
        user.id == current_user.id
        and payload.role != UserRole.ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove your own admin access",
        )

    if payload.role == UserRole.HEAD:
        department = (
            payload.department.strip()
            if payload.department
            else ""
        )

        if not department:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Department is required for a Head",
            )

        user.department = department

    user.role = payload.role

    # A user whose role is changed by an admin must
    # be approved and therefore able to log in.
    user.status = UserStatus.APPROVED

    db.commit()
    db.refresh(user)

    return user


@router.delete(
    "/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMIN)
    ),
):
    user = db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own account",
        )

    project_ids = db.scalars(
        select(Project.id).where(
            Project.created_by == user_id,
        )
    ).all()

    assigned_tickets = db.scalars(
        select(Ticket).where(
            Ticket.assignee_id == user_id,
        )
    ).all()

    for ticket in assigned_tickets:
        ticket.assignee_id = None

    # Other references to the user that would block the delete.
    db.execute(
        delete(TicketAssignee).where(TicketAssignee.user_id == user_id)
    )
    db.execute(
        update(Ticket)
        .where(Ticket.submitted_by == user_id)
        .values(submitted_by=None)
    )
    db.execute(
        update(Ticket)
        .where(Ticket.last_reviewed_by == user_id)
        .values(last_reviewed_by=None)
    )
    db.execute(
        update(TicketDeadlineHistory)
        .where(TicketDeadlineHistory.changed_by == user_id)
        .values(changed_by=None)
    )
    db.execute(
        delete(RefreshToken).where(RefreshToken.user_id == user_id)
    )
    db.execute(
        update(Event)
        .where(Event.created_by == user_id)
        .values(created_by=None)
    )

    tickets_to_delete = set()

    for ticket in db.scalars(
        select(Ticket).where(
            Ticket.created_by == user_id,
        )
    ).all():
        tickets_to_delete.add(ticket.id)

    if project_ids:
        for ticket in db.scalars(
            select(Ticket).where(
                Ticket.project_id.in_(project_ids),
            )
        ).all():
            tickets_to_delete.add(ticket.id)

    for ticket_id in sorted(tickets_to_delete):
        ticket = db.get(Ticket, ticket_id)
        if ticket is not None:
            db.delete(ticket)

    db.flush()

    for project_id in project_ids:
        project = db.get(Project, project_id)
        if project is not None:
            db.delete(project)

    db.delete(user)
    db.commit()


@router.post(
    "/{user_id}/reset-password",
    response_model=TemporaryPasswordResponse,
)
def reset_password(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMIN, UserRole.HEAD)
    ),
):
    """Give the person a one-time password. They must change it on sign-in."""
    user = db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not can_reset_password(current_user, user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can't reset this person's password",
        )

    password = temporary_password()
    user.password_hash = hash_password(password)
    user.must_change_password = True
    user.password_reset_requested_at = None
    db.commit()

    sessions.revoke_all(db, user.id)

    return TemporaryPasswordResponse(temporary_password=password)
