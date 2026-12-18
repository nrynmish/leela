from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.core.enums import ProjectStatus


class ProjectCreate(BaseModel):
    name: str = Field(
        min_length=1,
        max_length=255,
    )

    objective: str = Field(
        min_length=1,
    )

    description: str = Field(
        min_length=1,
    )

    deadline: datetime | None = None


class ProjectUpdate(BaseModel):
    name: str | None = Field(
        default=None,
        min_length=1,
        max_length=255,
    )

    objective: str | None = Field(
        default=None,
        min_length=1,
    )

    description: str | None = Field(
        default=None,
        min_length=1,
    )

    status: ProjectStatus | None = None

    deadline: datetime | None = None

    @field_validator("name", "objective", "description", "status")
    @classmethod
    def reject_null(cls, value):
        # Omit a field to leave it unchanged; null would violate NOT NULL.
        if value is None:
            raise ValueError("may not be null")
        return value


class ProjectResponse(BaseModel):
    id: int
    name: str
    objective: str
    description: str
    status: ProjectStatus
    deadline: datetime | None
    created_by: int
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }