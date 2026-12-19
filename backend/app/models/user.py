from datetime import datetime

from sqlalchemy import Boolean, DateTime, LargeBinary, String, false
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import Enum as SqlEnum

from app.core.enums import UserRole, UserStatus
from app.db.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    roll_no: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
    )

    full_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    department: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    role: Mapped[UserRole] = mapped_column(
        SqlEnum(UserRole),
        nullable=False,
        default=UserRole.MEMBER,
    )

    status: Mapped[UserStatus] = mapped_column(
        SqlEnum(UserStatus),
        nullable=False,
        default=UserStatus.APPROVED,
    )

    # Set when an admin hands out a temporary password: the person must
    # choose their own before doing anything else.
    must_change_password: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=false(),
    )

    # Set from the sign-in page's "Forgot password?"; admins and heads see
    # it on the People page and clear it by resetting the password.
    password_reset_requested_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Profile photo, already shrunk by the browser to a small square. Kept
    # in the database (the API has no disk on Vercel) and loaded only when
    # the photo itself is asked for.
    avatar: Mapped[bytes | None] = mapped_column(
        LargeBinary,
        nullable=True,
        deferred=True,
    )

    avatar_type: Mapped[str | None] = mapped_column(
        String(32),
        nullable=True,
    )

    avatar_updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    @property
    def avatar_version(self) -> int | None:
        """Changes whenever the photo does, so browsers can cache it forever."""
        if self.avatar_updated_at is None:
            return None
        return int(self.avatar_updated_at.timestamp())
