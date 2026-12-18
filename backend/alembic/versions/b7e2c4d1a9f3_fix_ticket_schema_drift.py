"""align tickets schema with the models

ticket_assignees.ticket_id gets ON DELETE CASCADE, and tickets.created_at /
updated_at become timestamptz, as the models declare. Existing values were
written as UTC, so they are converted with AT TIME ZONE 'UTC'.

Revision ID: b7e2c4d1a9f3
Revises: 3f1c2a7d9b10
Create Date: 2026-12-19 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = "b7e2c4d1a9f3"
down_revision: Union[str, Sequence[str], None] = "3f1c2a7d9b10"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_constraint(
        "ticket_assignees_ticket_id_fkey",
        "ticket_assignees",
        type_="foreignkey",
    )
    op.create_foreign_key(
        "ticket_assignees_ticket_id_fkey",
        "ticket_assignees",
        "tickets",
        ["ticket_id"],
        ["id"],
        ondelete="CASCADE",
    )

    for column in ("created_at", "updated_at"):
        op.execute(
            f"ALTER TABLE tickets ALTER COLUMN {column} "
            f"TYPE TIMESTAMP WITH TIME ZONE USING {column} AT TIME ZONE 'UTC'"
        )


def downgrade() -> None:
    for column in ("created_at", "updated_at"):
        op.execute(
            f"ALTER TABLE tickets ALTER COLUMN {column} "
            f"TYPE TIMESTAMP WITHOUT TIME ZONE USING {column} AT TIME ZONE 'UTC'"
        )

    op.drop_constraint(
        "ticket_assignees_ticket_id_fkey",
        "ticket_assignees",
        type_="foreignkey",
    )
    op.create_foreign_key(
        "ticket_assignees_ticket_id_fkey",
        "ticket_assignees",
        "tickets",
        ["ticket_id"],
        ["id"],
    )
