from functools import lru_cache
from typing import List
from urllib.parse import urlsplit
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "BON VOYAGE"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"

    SECRET_KEY: str = "bon-voyage-dev-secret-change-in-production-32chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    CORS_ORIGINS: str = (
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:8085,http://127.0.0.1:8085,"
        "http://localhost:8086,http://127.0.0.1:8086"
    )

    # Defaults to SQLite in local dev if DATABASE_URL isn't provided;
    # set postgresql+psycopg://... in production / Docker with PostGIS.
    DATABASE_URL: str = "sqlite:///./bonvoyage_dev.db"
    DB_POOL_SIZE: int = 1
    DB_MAX_OVERFLOW: int = 0
    DB_POOL_RECYCLE_SECONDS: int = 1800
    REDIS_URL: str = ""

    # Optional Firebase Auth
    FIREBASE_PROJECT_ID: str = ""
    FIREBASE_CLIENT_EMAIL: str = ""
    FIREBASE_PRIVATE_KEY: str = ""

    # AI Provider
    AI_PROVIDER: str = "deterministic"
    OPENAI_API_KEY: str = ""
    GEMINI_API_KEY: str = ""

    # External Provider Integrations (integration-ready placeholders)
    RAILWAY_API_BASE_URL: str = ""
    RAILWAY_API_KEY: str = ""
    BUS_API_BASE_URL: str = ""
    BUS_API_KEY: str = ""
    FLIGHT_API_BASE_URL: str = ""
    FLIGHT_API_KEY: str = ""
    METRO_GTFS_FEED_URL: str = ""
    ROUTING_ENGINE_URL: str = ""
    ROUTING_API_KEY: str = ""
    HOTEL_API_BASE_URL: str = ""
    HOTEL_API_KEY: str = ""
    WEATHER_API_KEY: str = ""
    TRAFFIC_API_KEY: str = ""

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_postgres(self) -> bool:
        return self.DATABASE_URL.startswith("postgresql")

    def validate_production_configuration(self) -> None:
        """Fail closed when Preview or Production has development defaults."""
        if self.APP_ENV.lower() not in {"preview", "production"}:
            return

        problems = []
        if self.DEBUG:
            problems.append("DEBUG must be false")
        if self.SECRET_KEY == "bon-voyage-dev-secret-change-in-production-32chars" or len(self.SECRET_KEY) < 32:
            problems.append("SECRET_KEY must be a unique secret of at least 32 characters")
        if not self.is_postgres:
            problems.append("DATABASE_URL must point to hosted PostgreSQL")
        origins = self.cors_origins_list
        if not origins or any(
            "*" in origin
            or (urlsplit(origin).hostname or "").lower() in {"localhost", "127.0.0.1", "::1"}
            for origin in origins
        ):
            problems.append("CORS_ORIGINS must list explicit production origins, without localhost or wildcards")
        if any(
            urlsplit(origin).scheme != "https"
            or not urlsplit(origin).netloc
            or urlsplit(origin).path not in {"", "/"}
            or urlsplit(origin).query
            or urlsplit(origin).fragment
            for origin in origins
        ):
            problems.append("every production CORS origin must use HTTPS")
        if problems:
            raise RuntimeError(
                f"Invalid {self.APP_ENV.lower()} deployment configuration: "
                + "; ".join(problems)
            )


@lru_cache
def get_settings() -> Settings:
    return Settings()
