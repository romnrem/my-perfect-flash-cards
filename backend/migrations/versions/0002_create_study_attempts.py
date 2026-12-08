"""Создаёт таблицу study_attempts для результатов тренировки."""

import sqlalchemy as sa
from alembic import op


revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "study_attempts",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column(
            "card_id",
            sa.Integer(),
            sa.ForeignKey("cards.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("outcome", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.func.current_timestamp(),
        ),
        sa.CheckConstraint(
            "outcome IN ('correct', 'incorrect', 'skipped')",
            name="ck_study_attempts_outcome",
        ),
    )
    op.create_index("ix_study_attempts_card_id", "study_attempts", ["card_id"])


def downgrade() -> None:
    op.drop_table("study_attempts")
