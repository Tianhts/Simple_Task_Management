from sqlalchemy import create_engine, event, make_url
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import StaticPool

from .config import settings


url = make_url(settings.database_url)
if url.drivername in {"postgres", "postgresql"}:
    url = url.set(drivername="postgresql+psycopg2")

engine_options = {"pool_pre_ping": True}
if url.get_backend_name() == "sqlite":
    engine_options["connect_args"] = {"check_same_thread": False}
    if url.database in (None, "", ":memory:"):
        engine_options["poolclass"] = StaticPool

engine = create_engine(url, **engine_options)
SessionLocal = sessionmaker(autoflush=False, bind=engine)

Base = declarative_base()


if url.get_backend_name() == "sqlite":
    @event.listens_for(engine, "connect")
    def enable_sqlite_foreign_keys(connection, _record):
        cursor = connection.cursor()
        try:
            cursor.execute("PRAGMA foreign_keys=ON")
        finally:
            cursor.close()


def get_db():
    with SessionLocal() as db:
        yield db
