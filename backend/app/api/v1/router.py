from datetime import datetime, timezone
from fastapi import APIRouter
from app.api.v1 import admin, auth, personal, travel
from app.core.config import get_settings

settings = get_settings()
api_router = APIRouter()


@api_router.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


api_router.include_router(auth.router)
api_router.include_router(travel.router)
api_router.include_router(personal.router)
api_router.include_router(admin.router)
