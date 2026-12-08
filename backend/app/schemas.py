from datetime import datetime
from typing import Literal, Self

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    computed_field,
    field_validator,
    model_validator,
)


class CardSides(BaseModel):
    en_text: str | None = None
    ru_text: str | None = None

    @field_validator("en_text", "ru_text")
    @classmethod
    def normalize_side(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None


class CardCreate(CardSides):
    @model_validator(mode="after")
    def require_at_least_one_side(self) -> Self:
        if self.en_text is None and self.ru_text is None:
            raise ValueError("At least one side of the card must contain text.")
        return self


class CardUpdate(CardSides):
    model_config = ConfigDict(extra="forbid")


class CardDetails(BaseModel):
    word: dict[str, int | str | None]
    phrases: list[dict[str, int | str | None]]


class StudyAttemptCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    card_id: int = Field(strict=True, ge=1, le=2**63 - 1)
    outcome: Literal["correct", "incorrect", "skipped"]


class StudyAttemptDetails(StudyAttemptCreate):
    id: str
    created_at: datetime


class AttemptStats(BaseModel):
    correct: int = 0
    incorrect: int = 0
    skipped: int = 0

    @computed_field
    @property
    def accuracy(self) -> float | None:
        graded_attempts = self.correct + self.incorrect
        return self.correct / graded_attempts if graded_attempts else None


class StudyStats(BaseModel):
    library: AttemptStats
    cards: dict[int, AttemptStats]
    decks: dict[int, AttemptStats]
