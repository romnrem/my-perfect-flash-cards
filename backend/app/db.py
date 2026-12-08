import sqlite3
from collections.abc import Iterator
from os import environ

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import ConnectionPoolEntry


engine = create_engine(environ["DATABASE_URL"])


@event.listens_for(engine, "connect")
def _enable_foreign_keys(
    connection: sqlite3.Connection, _connection_record: ConnectionPoolEntry
) -> None:
    # SQLite меняет настройку внешних ключей только вне транзакции
    previous_autocommit = connection.autocommit
    connection.autocommit = True
    try:
        connection.execute("PRAGMA foreign_keys = ON").close()
    finally:
        connection.autocommit = previous_autocommit


def get_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session
