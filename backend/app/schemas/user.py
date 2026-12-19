from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.core.enums import UserRole, UserStatus


class UserCreate(BaseModel):
    roll_no: str = Field(min_length=1, max_length=50)

    email: EmailStr

    full_name: str = Field(min_length=1, max_length=255)

    password: str = Field(min_length=8)

    department: str = Field(
        min_length=1,
        max_length=100,
    )


class UserLogin(BaseModel):
    roll_no: str

    password: str


class UserResponse(BaseModel):
    id: int
    roll_no: str
    email: EmailStr
    full_name: str
    role: UserRole
    department: str
    status: UserStatus
    must_change_password: bool = False
    # Photo at /users/{id}/avatar?v={avatar_version}; None means no photo.
    avatar_version: int | None = None

    model_config = {
        "from_attributes": True,
    }


class AdminUserResponse(UserResponse):
    password_reset_requested_at: datetime | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ForgotPasswordRequest(BaseModel):
    roll_no: str = Field(min_length=1, max_length=50)


class PasswordChange(BaseModel):
    # Not checked when the account is on a temporary password: the person
    # just signed in with it.
    current_password: str | None = None

    new_password: str = Field(min_length=8, max_length=128)


class TemporaryPasswordResponse(BaseModel):
    temporary_password: str
