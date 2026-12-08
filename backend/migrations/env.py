from alembic import context

from app.db import engine
from app.models import Base


if context.is_offline_mode():
    context.configure(
        url=engine.url,
        target_metadata=Base.metadata,
        literal_binds=True,
        transactional_ddl=True,
    )
    with context.begin_transaction():
        context.run_migrations()
else:
    with engine.begin() as connection:
        # Берём блокировку записи до чтения версии и фиксируем схему и ревизию вместе.
        connection.exec_driver_sql("BEGIN IMMEDIATE")
        context.configure(connection=connection, target_metadata=Base.metadata)
        context.run_migrations()
