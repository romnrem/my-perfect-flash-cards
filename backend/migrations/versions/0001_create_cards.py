"""Создаёт таблицу cards для слов и фраз."""

import sqlalchemy as sa
from alembic import op


revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "cards",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "parent_id", sa.Integer(), sa.ForeignKey("cards.id", ondelete="CASCADE")
        ),
        sa.Column("en_text", sa.Text()),
        sa.Column("ru_text", sa.Text()),
        sqlite_autoincrement=True,
    )


def downgrade() -> None:
    op.drop_table("cards")
