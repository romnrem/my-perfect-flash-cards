import sqlite3
from os import environ

from sqlalchemy import create_engine, event
from sqlalchemy.pool import ConnectionPoolEntry

# Это импортирует env.py Alembic, чтобы создать или изменить таблицы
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
