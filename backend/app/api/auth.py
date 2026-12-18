from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.config import settings

from app.core.enums import UserRole, UserStatus
from app.db.database import get_db
from app.models.user import User
from app.schemas.user import (
    UserCreate,
    UserResponse,
    UserLogin,
    TokenResponse,
)

from app.services import sessions
from app.services.security import (
    hash_password,
    verify_password,
    create_access_token,
)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

RefreshCookie = Cookie(
    default=None,
    alias=settings.REFRESH_COOKIE_NAME,
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    payload: UserCreate,
    db: Session = Depends(get_db),
):
    existing_roll = db.scalar(
        select(User).where(
            User.roll_no == payload.roll_no
        )
    )

    if existing_roll:
        raise HTTPException(
            status_code=400,
            detail="Roll number already exists",
        )

    existing_email = db.scalar(
        select(User).where(
            User.email == payload.email
        )
    )

    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Email already exists",
        )

    user = User(
        roll_no=payload.roll_no,
        email=payload.email,
        full_name=payload.full_name,
        department=payload.department,
        password_hash=hash_password(
            payload.password
        ),
        role=UserRole.MEMBER,
        status=UserStatus.PENDING,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@router.post(
    "/login",
    response_model=TokenResponse,
)
def login(
    payload: UserLogin,
    response: Response,
    db: Session = Depends(get_db),
):
    user = db.scalar(
        select(User).where(
            User.roll_no == payload.roll_no
        )
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if not verify_password(
        payload.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if user.status == UserStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your registration is pending admin approval",
        )

    if user.status == UserStatus.REJECTED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your registration has been rejected",
        )

    sessions.set_cookie(response, sessions.issue(db, user))

    return TokenResponse(
        access_token=create_access_token(str(user.id)),
    )


@router.post(
    "/refresh",
    response_model=TokenResponse,
)
def refresh(
    response: Response,
    db: Session = Depends(get_db),
    refresh_token: str | None = RefreshCookie,
):
    """Trade the refresh cookie for a new access token and a new cookie."""
    try:
        user, new_refresh_token = sessions.rotate(db, refresh_token)
    except sessions.InvalidSession:
        sessions.clear_cookie(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired",
            headers={
                # Starlette drops response.set_cookie on raised errors.
                "set-cookie": response.headers["set-cookie"],
            },
        )

    sessions.set_cookie(response, new_refresh_token)

    return TokenResponse(
        access_token=create_access_token(str(user.id)),
    )


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
)
def logout(
    response: Response,
    db: Session = Depends(get_db),
    refresh_token: str | None = RefreshCookie,
):
    """End this browser's session."""
    sessions.revoke(db, refresh_token)
    sessions.clear_cookie(response)


@router.post(
    "/logout-everywhere",
    status_code=status.HTTP_204_NO_CONTENT,
)
def logout_everywhere(
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Revoke every session of the current user, on every device."""
    sessions.revoke_all(db, current_user.id)
    sessions.clear_cookie(response)
