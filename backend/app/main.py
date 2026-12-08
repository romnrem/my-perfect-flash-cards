from collections.abc import Iterable
from datetime import UTC
from random import shuffle
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Path, Response
from sqlalchemy import delete, func, select, text
from sqlalchemy.orm import Session

from .db import get_session
from .models import Card, StudyAttempt
from .schemas import (
    AttemptStats,
    CardCreate,
    CardDetails,
    CardUpdate,
    StudyAttemptCreate,
    StudyAttemptDetails,
    StudyStats,
)

app = FastAPI(title="My Perfect Flash Cards")


def _card_to_dict(card: Card) -> dict[str, int | str | None]:
    return {
        "id": card.id,
        "parent_id": card.parent_id,
        "en_text": card.en_text,
        "ru_text": card.ru_text,
    }


def _card_details(word: Card, phrases: Iterable[Card]) -> CardDetails:
    return CardDetails(
        word=_card_to_dict(word),
        phrases=[_card_to_dict(phrase) for phrase in phrases],
    )


def _get_word_or_404(session: Session, card_id: int) -> Card:
    word = session.get(Card, card_id)
    if word is None or word.parent_id is not None:
        raise HTTPException(status_code=404, detail="Word card not found.")
    return word


def _save_new_card(
    session: Session, data: CardCreate, parent_id: int | None
) -> dict[str, int | str | None]:
    card = Card(parent_id=parent_id, en_text=data.en_text, ru_text=data.ru_text)
    session.add(card)
    session.flush()
    result = _card_to_dict(card)
    session.commit()
    return result


@app.get("/api/cards")
def list_cards(
    session: Annotated[Session, Depends(get_session)],
) -> list[dict[str, int | str | None]]:
    statement = select(Card).where(Card.parent_id.is_(None)).order_by(Card.id)
    cards = session.scalars(statement)
    return [_card_to_dict(card) for card in cards]


@app.get("/api/cards/{card_id}")
def get_card(
    card_id: Annotated[int, Path(ge=1, le=2**63 - 1)],
    session: Annotated[Session, Depends(get_session)],
) -> CardDetails:
    word = _get_word_or_404(session, card_id)

    statement = select(Card).where(Card.parent_id == word.id).order_by(Card.id)
    phrases = session.scalars(statement)
    return _card_details(word, phrases)


@app.post("/api/cards", status_code=201)
def create_card(
    data: CardCreate,
    session: Annotated[Session, Depends(get_session)],
) -> dict[str, int | str | None]:
    return _save_new_card(session, data, parent_id=None)


@app.post("/api/cards/{card_id}/phrases", status_code=201)
def create_phrase(
    card_id: Annotated[int, Path(ge=1, le=2**63 - 1)],
    data: CardCreate,
    session: Annotated[Session, Depends(get_session)],
) -> dict[str, int | str | None]:
    # Проверяем родителя и вставляем фразу в одной транзакции записи.
    session.execute(text("BEGIN IMMEDIATE"))
    word = _get_word_or_404(session, card_id)
    return _save_new_card(session, data, parent_id=word.id)


@app.patch("/api/cards/{card_id}")
def update_card(
    card_id: Annotated[int, Path(ge=1, le=2**63 - 1)],
    data: CardUpdate,
    session: Annotated[Session, Depends(get_session)],
) -> dict[str, int | str | None]:
    changes = data.model_dump(exclude_unset=True)

    # Резервируем запись до чтения, чтобы два запроса не очистили обе стороны.
    session.execute(text("BEGIN IMMEDIATE"))
    card = session.get(Card, card_id)
    if card is None:
        raise HTTPException(status_code=404, detail="Card not found.")

    en_text = changes.get("en_text", card.en_text)
    ru_text = changes.get("ru_text", card.ru_text)
    if en_text is None and ru_text is None:
        raise HTTPException(
            status_code=422, detail="At least one side of the card must contain text."
        )

    card.en_text = en_text
    card.ru_text = ru_text
    result = _card_to_dict(card)
    session.commit()
    return result


@app.delete("/api/cards/{card_id}", status_code=204, response_class=Response)
def delete_card(
    card_id: Annotated[int, Path(ge=1, le=2**63 - 1)],
    session: Annotated[Session, Depends(get_session)],
) -> None:
    statement = delete(Card).where(Card.id == card_id).returning(Card.id)
    deleted_id = session.scalar(statement)
    if deleted_id is None:
        raise HTTPException(status_code=404, detail="Card not found.")
    session.commit()


def _study_accuracy_by_word(session: Session) -> dict[int, float]:
    word_id_expression = func.coalesce(Card.parent_id, Card.id)
    correct_count = func.count().filter(StudyAttempt.outcome == "correct")
    statement = (
        select(word_id_expression, correct_count, func.count())
        .join_from(StudyAttempt, Card, Card.id == StudyAttempt.card_id)
        .where(StudyAttempt.outcome.in_(("correct", "incorrect")))
        .group_by(word_id_expression)
    )
    return {
        word_id: AttemptStats(correct=correct, incorrect=total - correct).accuracy or 0.0
        for word_id, correct, total in session.execute(statement)
    }


@app.get("/api/study/queue")
def get_study_queue(
    session: Annotated[Session, Depends(get_session)],
    order: Literal["weakest", "random"] = "weakest",
) -> list[CardDetails]:
    # Карточки и оценки в weakest читаются из одного снимка базы.
    session.execute(text("BEGIN"))
    statement = select(Card).order_by(Card.id)
    words: list[Card] = []
    phrases_by_word: dict[int, list[Card]] = {}

    for card in session.scalars(statement):
        en_text = (card.en_text or "").strip()
        ru_text = (card.ru_text or "").strip()
        if not en_text or not ru_text:
            continue

        if card.parent_id is None:
            words.append(card)
        else:
            phrases_by_word.setdefault(card.parent_id, []).append(card)

    if order == "random":
        shuffle(words)
    else:
        accuracy = _study_accuracy_by_word(session)
        words.sort(key=lambda word: (accuracy.get(word.id, 0.0), word.id))

    return [_card_details(word, phrases_by_word.get(word.id, [])) for word in words]


@app.put(
    "/api/study/attempts/{attempt_id}",
    responses={201: {"model": StudyAttemptDetails}},
)
def save_study_attempt(
    attempt_id: str,
    data: StudyAttemptCreate,
    response: Response,
    session: Annotated[Session, Depends(get_session)],
) -> StudyAttemptDetails:
    # Проверка ID и вставка идут в одной транзакции для одновременных повторов.
    session.execute(text("BEGIN IMMEDIATE"))
    attempt = session.get(StudyAttempt, attempt_id)
    if attempt is None:
        if session.get(Card, data.card_id) is None:
            raise HTTPException(status_code=404, detail="Card not found.")
        attempt = StudyAttempt(
            id=attempt_id, card_id=data.card_id, outcome=data.outcome
        )
        session.add(attempt)
        session.flush()
        response.status_code = 201
    elif attempt.card_id != data.card_id or attempt.outcome != data.outcome:
        raise HTTPException(
            status_code=409, detail="Study attempt ID is already in use."
        )

    result = StudyAttemptDetails(
        id=attempt.id,
        card_id=data.card_id,
        outcome=data.outcome,
        created_at=attempt.created_at.replace(tzinfo=UTC),
    )
    session.commit()
    return result


@app.get("/api/stats")
def get_study_stats(session: Annotated[Session, Depends(get_session)]) -> StudyStats:
    statement = (
        select(
            Card.id,
            func.coalesce(Card.parent_id, Card.id),
            func.count().filter(StudyAttempt.outcome == "correct"),
            func.count().filter(StudyAttempt.outcome == "incorrect"),
            func.count().filter(StudyAttempt.outcome == "skipped"),
        )
        .outerjoin(StudyAttempt, StudyAttempt.card_id == Card.id)
        .group_by(Card.id, Card.parent_id)
        .order_by(Card.id)
    )
    library = AttemptStats()
    cards: dict[int, AttemptStats] = {}
    decks: dict[int, AttemptStats] = {}

    for card_id, word_id, correct, incorrect, skipped in session.execute(statement):
        cards[card_id] = AttemptStats(correct=correct, incorrect=incorrect, skipped=skipped)
        deck = decks.setdefault(word_id, AttemptStats())
        for summary in (deck, library):
            summary.correct += correct
            summary.incorrect += incorrect
            summary.skipped += skipped

    return StudyStats(library=library, cards=cards, decks=decks)
