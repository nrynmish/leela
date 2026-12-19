from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_signed_in_user
from app.core.enums import UserStatus
from app.db.database import get_db
from app.models.user import User
from app.schemas.user import UserResponse

router = APIRouter(
    prefix="/users",
    tags=["Users"],
)


@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_signed_in_user)):
    return current_user


@router.get("", response_model=list[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.scalars(
        select(User)
        .where(User.status == UserStatus.APPROVED)
        .order_by(User.id.asc())
    ).all()


MAX_AVATAR_BYTES = 512 * 1024


def _image_type(data: bytes) -> str | None:
    """Trust the bytes, not the header: JPEG, PNG or WebP only."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


@router.put("/me/avatar", response_model=UserResponse)
async def set_avatar(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Replace your profile photo. Send the image as the raw request body."""
    data = await request.body()

    if len(data) > MAX_AVATAR_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Photo is too large (512 KB at most)",
        )

    kind = _image_type(data)
    if not kind:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Use a JPEG, PNG or WebP photo",
        )

    current_user.avatar = data
    current_user.avatar_type = kind
    current_user.avatar_updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(current_user)

    return current_user


@router.delete("/me/avatar", response_model=UserResponse)
def remove_avatar(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    current_user.avatar = None
    current_user.avatar_type = None
    current_user.avatar_updated_at = None
    db.commit()
    db.refresh(current_user)

    return current_user


@router.get("/{user_id}/avatar")
def get_avatar(
    user_id: int,
    db: Session = Depends(get_db),
):
    """The photo itself. Open like any image: <img> tags can't send a token.

    The URL carries the photo's version, so it is cached for a year and a
    new photo gets a new URL.
    """
    user = db.get(User, user_id)

    if not user or user.avatar is None or user.status != UserStatus.APPROVED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No photo")

    return Response(
        content=user.avatar,
        media_type=user.avatar_type or "application/octet-stream",
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )
