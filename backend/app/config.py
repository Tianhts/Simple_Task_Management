import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv


@dataclass(frozen=True)
class Settings:
    database_url: str = field(repr=False)
    secret_key: str = field(repr=False)
    algorithm: str
    access_token_expire_minutes: int
    cors_origins: tuple[str, ...]
    gemini_api_key: str = field(repr=False)
    gemini_model: str


def load_settings() -> Settings:
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")

    database_url = os.getenv("DATABASE_URL", "").strip()
    if not database_url:
        raise RuntimeError("Set DATABASE_URL in backend/.env or the process environment.")

    secret_key = os.getenv("SECRET_KEY", "").strip()
    if len(secret_key.encode()) < 32:
        raise RuntimeError("Set SECRET_KEY to a random value of at least 32 bytes in backend/.env.")

    access_token_expire_minutes = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
    if access_token_expire_minutes <= 0:
        raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be positive.")

    origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
    return Settings(
        database_url=database_url,
        secret_key=secret_key,
        algorithm=os.getenv("ALGORITHM", "HS256").strip() or "HS256",
        access_token_expire_minutes=access_token_expire_minutes,
        cors_origins=tuple(origin.strip() for origin in origins.split(",") if origin.strip()),
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.5-flash-lite",
    )


settings = load_settings()
