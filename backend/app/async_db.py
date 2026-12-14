import sqlite3
from collections.abc import AsyncIterator
from os import environ

from sqlalchemy import event, make_url
from sqlalchemy.engine.interfaces import DBAPIConnection
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import ConnectionPoolEntry


database_url = make_url(environ["DATABASE_URL"]).set(drivername="sqlite+aiosqlite")
async_engine = create_async_engine(
    database_url,
    # Сохраняем явные BEGIN и BEGIN IMMEDIATE в обработчиках
    connect_args={"autocommit": sqlite3.LEGACY_TRANSACTION_CONTROL},
)
session_factory = async_sessionmaker(async_engine)


@event.listens_for(async_engine.sync_engine, "connect")
def _enable_foreign_keys(
    connection: DBAPIConnection, _connection_record: ConnectionPoolEntry
) -> None:
    # Новое соединение ещё вне транзакции, поэтому SQLite применит PRAGMA
    cursor = connection.cursor()
    try:
        cursor.execute("PRAGMA foreign_keys = ON")
    finally:
        cursor.close()


async def get_async_session() -> AsyncIterator[AsyncSession]:
    async with session_factory() as session:
        yield session
