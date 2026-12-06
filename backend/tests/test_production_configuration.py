import pytest
from unittest.mock import Mock

from app.core.config import Settings, get_settings
from app.database.session import Base
from app.main import app


def production_settings(**overrides):
    values = {
        "APP_ENV": "production",
        "DEBUG": False,
        "SECRET_KEY": "a-distinct-production-secret-at-least-32-chars",
        "DATABASE_URL": "postgresql+psycopg://user:password@db.example.test:5432/travel",
        "CORS_ORIGINS": "https://bon-voyage.example.test,https://www.example.test",
    }
    values.update(overrides)
    return Settings(**values)


def test_production_configuration_accepts_explicit_secure_values():
    production_settings().validate_production_configuration()


@pytest.mark.parametrize(
    ("key", "value", "message"),
    [
        ("DEBUG", True, "DEBUG must be false"),
        ("SECRET_KEY", "bon-voyage-dev-secret-change-in-production-32chars", "SECRET_KEY"),
        ("DATABASE_URL", "sqlite:///./local.db", "hosted PostgreSQL"),
        ("CORS_ORIGINS", "*", "explicit production origins"),
        ("CORS_ORIGINS", "https://*.vercel.app", "wildcards"),
        ("CORS_ORIGINS", "https://site.example.test/path", "HTTPS"),
        ("CORS_ORIGINS", "http://localhost:3000", "HTTPS"),
    ],
)
def test_production_configuration_rejects_unsafe_values(key, value, message):
    with pytest.raises(RuntimeError, match=message):
        production_settings(**{key: value}).validate_production_configuration()


@pytest.mark.asyncio
async def test_production_lifespan_does_not_create_schema_or_seed_demo_data(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "APP_ENV", "production")
    monkeypatch.setattr(settings, "DEBUG", False)
    monkeypatch.setattr(settings, "SECRET_KEY", "a-distinct-production-secret-at-least-32-chars")
    monkeypatch.setattr(
        settings,
        "DATABASE_URL",
        "postgresql+psycopg://user:password@db.example.test:5432/travel",
    )
    monkeypatch.setattr(
        settings,
        "CORS_ORIGINS",
        "https://bon-voyage.example.test",
    )
    create_all = Mock()
    seed = Mock()
    monkeypatch.setattr(Base.metadata, "create_all", create_all)
    monkeypatch.setattr("app.main.seed_database", seed)

    async with app.router.lifespan_context(app):
        pass

    create_all.assert_not_called()
    seed.assert_not_called()
