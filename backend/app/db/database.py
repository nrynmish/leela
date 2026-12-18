import os
from datetime import UTC, datetime

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from sqlalchemy.pool import NullPool

from app.core.config import settings


def normalize_database_url(url: str) -> str:
    """Accept the postgres:// form Supabase and others hand out.

    SQLAlchemy only knows postgresql://, and needs +psycopg to pick
    psycopg 3 explicitly.
    """
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


DATABASE_URL = normalize_database_url(settings.DATABASE_URL)

# On Vercel every request may run in a fresh function instance, so keeping
# a pool of connections open is pointless: let Supabase's pooler (Supavisor)
# do the pooling. The transaction pooler (port 6543) also can't keep
# server-side prepared statements, so psycopg must not create them.
SERVERLESS = bool(os.getenv("VERCEL"))

engine_options: dict = {
    "echo": os.getenv("SQL_ECHO", "").lower() in ("1", "true"),
    "pool_pre_ping": True,
}

if DATABASE_URL.startswith("postgresql+psycopg://"):
    engine_options["connect_args"] = {"prepare_threshold": None}

if SERVERLESS:
    engine_options["poolclass"] = NullPool

engine = create_engine(DATABASE_URL, **engine_options)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def utcnow() -> datetime:
    """Naive UTC timestamp, matching the DateTime (without time zone) columns."""
    return datetime.now(UTC).replace(tzinfo=None)


def utcnow_aware() -> datetime:
    """Aware UTC timestamp, for DateTime(timezone=True) columns."""
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
