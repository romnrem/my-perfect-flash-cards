from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Card(Base):
    __tablename__ = "cards"
    # SQLite присваивает новым карточкам ID в порядке возрастания
    __table_args__ = {"sqlite_autoincrement": True}

    # Первичный ключ, SQLite присваивает ID при вставке строки
    id: Mapped[int] = mapped_column(primary_key=True)

    # У слова parent_id равен NULL, у фразы здесь ID слова
    # При включённой проверке внешних ключей SQLite удаляет фразы вместе со словом
    parent_id: Mapped[int | None] = mapped_column(
        ForeignKey("cards.id", ondelete="CASCADE")
    )

    # Английская и русская стороны. Незаданная сторона хранится как NULL
    en_text: Mapped[str | None] = mapped_column(Text)
    ru_text: Mapped[str | None] = mapped_column(Text)


class StudyAttempt(Base):
    __tablename__ = "study_attempts"
    __table_args__ = (
        CheckConstraint(
            "outcome IN ('correct', 'incorrect', 'skipped')",
            name="ck_study_attempts_outcome",
        ),
    )

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    card_id: Mapped[int] = mapped_column(
        ForeignKey("cards.id", ondelete="CASCADE"), index=True
    )
    outcome: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.current_timestamp()
    )
