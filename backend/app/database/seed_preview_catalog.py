"""Explicitly seed the preview with demo catalog rows, never demo accounts."""

from app.core.config import get_settings
from app.database.seed import seed_database
from app.database.session import SessionLocal
from app.models.entities import AccommodationRecord, Location, TransportMode, User, UserRole
import app.models  # noqa: F401 - ensure all schema models are registered


def main() -> None:
    settings = get_settings()
    if settings.APP_ENV.lower() != "preview":
        raise RuntimeError("The demo catalog seeder is restricted to APP_ENV=preview.")
    settings.validate_production_configuration()

    db = SessionLocal()
    try:
        occupied_models = (User, UserRole, Location, TransportMode, AccommodationRecord)
        if any(db.query(model).first() is not None for model in occupied_models):
            raise RuntimeError(
                "Preview database is not empty; refusing to add seed rows. "
                "No existing records were changed."
            )
        seed_database(db, include_demo_accounts=False)
    finally:
        db.close()


if __name__ == "__main__":
    main()
