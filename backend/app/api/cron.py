"""Scheduled jobs, triggered by Vercel Cron (see backend/vercel.json)."""

import hmac
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.api.tickets import expire_overdue_tickets
from app.core.config import settings
from app.db.database import get_db


router = APIRouter(
    prefix="/cron",
    tags=["Cron"],
    include_in_schema=False,
)


def require_cron_secret(
    authorization: str | None = Header(default=None),
) -> None:
    if not settings.CRON_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="CRON_SECRET is not configured",
        )

    expected = f"Bearer {settings.CRON_SECRET}"

    if not authorization or not hmac.compare_digest(authorization, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid cron secret",
        )


@router.get(
    "/expire-overdue-tickets",
    dependencies=[Depends(require_cron_secret)],
)
def run_expire_overdue_tickets(db: Session = Depends(get_db)):
    """Move overdue, unsubmitted tickets back to the backlog. Idempotent."""
    now = datetime.now(timezone.utc)
    expired = expire_overdue_tickets(db, now)

    return {
        "expired": [ticket.key for ticket in expired],
        "checked_at": now.isoformat(),
    }
