from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

EventCategory = Literal[
    "meeting", "build", "testing", "competition", "workshop", "social", "other"
]
EventAudience = Literal["everyone", "department", "leads"]


def _aware(value: datetime | None) -> datetime | None:
    if value is not None and value.tzinfo is None:
        raise ValueError("must include a time zone offset")
    return value


class EventCreate(BaseModel):
    model_config = {"str_strip_whitespace": True}

    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    category: EventCategory
    audience: EventAudience = "everyone"
    department: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=200)
    starts_at: datetime
    ends_at: datetime | None = None
    all_day: bool = False

    _check_tz = field_validator("starts_at", "ends_at")(lambda cls, v: _aware(v))

    @model_validator(mode="after")
    def check(self):
        if self.ends_at and self.ends_at < self.starts_at:
            raise ValueError("ends_at must not be before starts_at")
        if self.audience == "department" and not self.department:
            raise ValueError("department is required for a department event")
        if self.audience != "department":
            self.department = None
        return self


class EventUpdate(BaseModel):
    model_config = {"str_strip_whitespace": True}

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    category: EventCategory | None = None
    audience: EventAudience | None = None
    department: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=200)
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    all_day: bool | None = None

    _check_tz = field_validator("starts_at", "ends_at")(lambda cls, v: _aware(v))

    @field_validator("title", "description", "category", "audience", "starts_at", "all_day")
    @classmethod
    def reject_null(cls, value):
        # Omit a field to leave it unchanged; null would violate NOT NULL.
        if value is None:
            raise ValueError("may not be null")
        return value


class EventResponse(BaseModel):
    id: int
    title: str
    description: str
    category: EventCategory
    audience: EventAudience
    department: str | None
    location: str | None
    starts_at: datetime
    ends_at: datetime | None
    all_day: bool
    created_by: int | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
