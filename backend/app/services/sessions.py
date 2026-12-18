"""Refresh-token sessions: issue, rotate, revoke.

Every refresh token is recorded by its `jti`. Refreshing revokes the
presented token and issues a successor. If a token that was already
rotated is presented again after the grace window, it has probably been
copied, so every session of that user is revoked.
"""

import secrets
from datetime import UTC, datetime, timedelta

from fastapi import Response
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import UserStatus
from app.db.database import utcnow
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.services.security import (
    create_refresh_token,
    decode_token,
    user_id_from_payload,
)


class InvalidSession(Exception):
    pass


def issue(db: Session, user: User) -> str:
    """Record and return a new refresh token for the user. Commits."""
    jti = secrets.token_urlsafe(24)
    expire = datetime.now(UTC) + timedelta(
        days=settings.REFRESH_TOKEN_EXPIRE_DAYS
    )

    db.add(
        RefreshToken(
            jti=jti,
            user_id=user.id,
            expires_at=expire.replace(tzinfo=None),
        )
    )
    db.commit()

    return create_refresh_token(str(user.id), jti, expire)


def _lookup(db: Session, token: str | None) -> tuple[RefreshToken, User]:
    claims = decode_token(token) if token else {}

    if claims.get("type") != "refresh" or not claims.get("jti"):
        raise InvalidSession

    record = db.scalar(
        select(RefreshToken).where(RefreshToken.jti == claims["jti"])
    )
    user = db.get(User, user_id_from_payload(claims) or 0)

    if not record or not user or record.user_id != user.id:
        raise InvalidSession

    return record, user


def revoke_all(db: Session, user_id: int) -> None:
    db.execute(
        update(RefreshToken)
        .where(
            RefreshToken.user_id == user_id,
            RefreshToken.revoked_at.is_(None),
        )
        .values(revoked_at=utcnow())
    )
    db.commit()


def _within_grace(db: Session, record: RefreshToken, now: datetime) -> bool:
    """Whether a rotated token may still be used, e.g. by a second tab.

    Only while the grace window is open, and only if the newest token in
    its rotation chain is still live. Sign-out and sign-out-everywhere
    revoke without a successor, which ends the whole chain.
    """
    if record.replaced_by is None or now - record.revoked_at >= timedelta(
        seconds=settings.REFRESH_REUSE_GRACE_SECONDS
    ):
        return False

    current = record

    # Chains are short; the bound only guards against bad data.
    for _ in range(100):
        if current.replaced_by is None:
            return current.revoked_at is None

        current = db.scalar(
            select(RefreshToken).where(RefreshToken.jti == current.replaced_by)
        )

        if current is None:
            return False

    return False


def rotate(db: Session, token: str | None) -> tuple[User, str]:
    """Exchange a refresh token for a new one. Raises InvalidSession."""
    record, user = _lookup(db, token)
    now = utcnow()

    if record.expires_at <= now or user.status != UserStatus.APPROVED:
        raise InvalidSession

    if record.revoked_at is not None:
        if not _within_grace(db, record, now):
            # A spent token came back: assume it was stolen.
            revoke_all(db, user.id)
            raise InvalidSession

    new_token = issue(db, user)

    if record.revoked_at is None:
        record.revoked_at = now
        record.replaced_by = decode_token(new_token)["jti"]
        db.commit()

    return user, new_token


def revoke(db: Session, token: str | None) -> None:
    """Revoke one refresh token. Unknown or invalid tokens are ignored."""
    try:
        record, _ = _lookup(db, token)
    except InvalidSession:
        return

    if record.revoked_at is None:
        record.revoked_at = utcnow()
        db.commit()


def set_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        settings.REFRESH_COOKIE_NAME,
        token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="strict",
        path="/",
    )


def clear_cookie(response: Response) -> None:
    response.delete_cookie(
        settings.REFRESH_COOKIE_NAME,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="strict",
        path="/",
    )
