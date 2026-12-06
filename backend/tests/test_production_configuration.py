import pytest
from unittest.mock import Mock
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.database.seed import seed_database
from app.database.session import Base
from app.main import app
from app.models.entities import AccommodationRecord, Location, TransportSchedule, User, UserRole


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
@pytest.mark.parametrize("environment", ["preview", "production"])
async def test_deployment_lifespan_does_not_create_schema_or_seed_accounts(
    monkeypatch, environment
):
    settings = get_settings()
    monkeypatch.setattr(settings, "APP_ENV", environment)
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


def test_preview_catalog_seed_has_no_fixed_users_and_labels_demo_content(tmp_path):
    preview_engine = create_engine(f"sqlite:///{tmp_path / 'preview.db'}")
    Base.metadata.create_all(bind=preview_engine)
    try:
        with Session(preview_engine) as db:
            seed_database(db, include_demo_accounts=False)
            assert db.query(User).count() == 0
            assert db.query(UserRole).count() > 0
            assert db.query(Location).count() > 0
            assert db.query(AccommodationRecord).count() > 0
            assert db.query(TransportSchedule).count() > 0
            assert {
                row.data_status
                for row in db.query(TransportSchedule).all()
            } == {"DEMONSTRATION"}
    finally:
        preview_engine.dispose()
