from typing import Self

from pydantic import BaseModel, field_validator, model_validator

class CardCreate(BaseModel):
    en_text: str | None = None
    ru_text: str | None = None

    @field_validator("en_text", "ru_text")
    @classmethod
    def normalize_side(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None

    @model_validator(mode="after")
    def require_at_least_one_side(self) -> Self:
        if self.en_text is None and self.ru_text is None:
            raise ValueError("At least one side of the card must contain text.")
        return self
