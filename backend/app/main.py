from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.logging import StructuredLoggingMiddleware, logger
from app.database.seed import seed_database
from app.database.session import Base, SessionLocal, engine
import app.models  # noqa: F401 - register all SQLAlchemy models

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.validate_production_configuration()
    if settings.APP_ENV.lower() not in {"preview", "production"}:
        logger.info("Initializing local BON VOYAGE schema and demonstration seed data...")
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
    else:
        logger.info(
            "%s schema is managed by Alembic; automatic demo-user seeding is disabled.",
            settings.APP_ENV,
        )
    yield
    logger.info("Shutting down BON VOYAGE API.")


app = FastAPI(
    title="BON VOYAGE — AI Travel Intelligence API",
    description="All Transport. All Prices. One AI. Versioned REST API for multimodal travel planning.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(StructuredLoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Authorization", "Content-Type", "X-Requested-With"],
)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)
