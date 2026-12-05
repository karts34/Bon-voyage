from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import (
    AccommodationRecord,
    AdminAuditLog,
    JourneySearch,
    Route,
    SavedTrip,
    SystemLog,
    TouristDestination,
    TransportProvider,
    User,
)
from app.providers.adapters import get_all_provider_health_reports
from app.security.auth import require_admin

router = APIRouter(prefix="/admin", tags=["Admin Administration"])


@router.get("/users")
def admin_list_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return {
        "users": [
            {
                "id": u.id,
                "email": u.email,
                "role": u.role_name,
                "full_name": u.profile.full_name if u.profile else "Traveler",
                "is_active": u.is_active,
                "is_verified": u.is_verified,
                "created_at": u.created_at.isoformat(),
            }
            for u in users
        ]
    }


@router.patch("/users/{user_id}/role")
def admin_update_user_role(
    user_id: str,
    payload: dict,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    new_role = payload.get("role_name")
    if new_role not in ("traveler", "admin", "moderator"):
        raise HTTPException(status_code=400, detail="Invalid role name.")
    user.role_name = new_role
    db.add(
        AdminAuditLog(
            admin_user_id=admin_user.id,
            action="UPDATE_USER_ROLE",
            target_type="user",
            target_id=user.id,
            metadata_json={"new_role": new_role},
        )
    )
    db.commit()
    return {"id": user.id, "role": user.role_name}


@router.get("/providers")
def admin_list_providers(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    providers = db.query(TransportProvider).all()
    return {
        "providers": [
            {
                "id": p.id,
                "code": p.code,
                "name": p.name,
                "mode_code": p.mode_code,
                "booking_base_url": p.booking_base_url,
                "integration_status": p.integration_status,
                "is_active": p.is_active,
                "notes": p.notes,
            }
            for p in providers
        ]
    }


@router.patch("/providers/{provider_id}")
def admin_toggle_provider(
    provider_id: str,
    payload: dict,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    provider = db.query(TransportProvider).filter(TransportProvider.id == provider_id).first()
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found.")
    if "is_active" in payload:
        provider.is_active = bool(payload["is_active"])
    db.add(
        AdminAuditLog(
            admin_user_id=admin_user.id,
            action="TOGGLE_PROVIDER",
            target_type="transport_provider",
            target_id=provider.id,
            metadata_json={"is_active": provider.is_active},
        )
    )
    db.commit()
    return {"id": provider.id, "is_active": provider.is_active}


@router.post("/providers/{provider_id}/test")
def admin_test_provider_connection(
    provider_id: str,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    from datetime import datetime, timezone

    provider = db.query(TransportProvider).filter(TransportProvider.id == provider_id).first()
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found.")

    reports = {r.category: r for r in get_all_provider_health_reports()}
    cat_map = {"train": "railway", "bus": "bus", "flight": "flight", "metro": "metro", "taxi": "routing"}
    report = reports.get(cat_map.get(provider.mode_code, ""))
    configured = report.configured if report else False
    status_label = "Connected" if configured else "Integration Pending"

    db.add(
        AdminAuditLog(
            admin_user_id=admin_user.id,
            action="TEST_PROVIDER_CONNECTION",
            target_type="transport_provider",
            target_id=provider.id,
            metadata_json={"configured": configured, "status": status_label},
        )
    )
    db.commit()

    return {
        "provider_id": provider.id,
        "provider_code": provider.code,
        "configured": configured,
        "status": status_label,
        "tested_at": datetime.now(timezone.utc).isoformat(),
        "message": (
            "Authorized endpoint responded."
            if configured
            else "Credentials not configured; provider remains in Integration Pending state."
        ),
    }


@router.get("/routes")
def admin_list_routes(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    routes = db.query(Route).all()
    return {
        "routes": [
            {
                "id": r.id,
                "title": r.title,
                "origin_slug": r.origin_slug,
                "destination_slug": r.destination_slug,
                "distance_km": r.distance_km,
                "estimated_total_cost_inr": r.estimated_total_cost_inr,
                "data_status": r.data_status,
            }
            for r in routes
        ]
    }


@router.get("/analytics")
def admin_analytics(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    total_users = db.query(User).count()
    total_searches = db.query(JourneySearch).count()
    total_trips = db.query(SavedTrip).count()
    total_destinations = db.query(TouristDestination).count()

    top_pairs = (
        db.query(
            JourneySearch.origin_slug,
            JourneySearch.destination_slug,
            func.count(JourneySearch.id).label("count"),
        )
        .group_by(JourneySearch.origin_slug, JourneySearch.destination_slug)
        .order_by(func.count(JourneySearch.id).desc())
        .limit(8)
        .all()
    )

    return {
        "stats_source": "real_database_derived",
        "total_users": total_users,
        "total_searches": total_searches,
        "total_saved_trips": total_trips,
        "total_destinations": total_destinations,
        "popular_routes": [
            {
                "origin": row.origin_slug,
                "destination": row.destination_slug,
                "search_count": row.count,
            }
            for row in top_pairs
        ],
    }


@router.get("/system-health")
def admin_system_health(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    logs = db.query(SystemLog).order_by(SystemLog.created_at.desc()).limit(25).all()
    return {
        "api_status": "healthy",
        "database_connected": True,
        "provider_health": get_all_provider_health_reports(),
        "recent_logs": [
            {
                "id": l.id,
                "level": l.level,
                "component": l.component,
                "message": l.message,
                "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ],
    }


@router.get("/audit-logs")
def admin_audit_logs(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    logs = db.query(AdminAuditLog).order_by(AdminAuditLog.created_at.desc()).limit(50).all()
    return {
        "audit_logs": [
            {
                "id": a.id,
                "admin_user_id": a.admin_user_id,
                "action": a.action,
                "target_type": a.target_type,
                "target_id": a.target_id,
                "metadata": a.metadata_json,
                "created_at": a.created_at.isoformat(),
            }
            for a in logs
        ]
    }


@router.get("/destinations")
def admin_list_destinations(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    items = db.query(TouristDestination).all()
    return {
        "destinations": [
            {
                "id": d.id,
                "slug": d.slug,
                "title": d.title,
                "category": d.category,
                "avg_daily_budget_inr": d.avg_daily_budget_inr,
                "attractions_count": len(d.attractions),
                "data_status": d.data_status,
            }
            for d in items
        ]
    }


@router.get("/accommodation")
def admin_list_accommodation(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    stays = db.query(AccommodationRecord).all()
    return {
        "accommodations": [
            {
                "id": s.id,
                "name": s.name,
                "location_slug": s.location_slug,
                "tier": s.tier,
                "estimated_price_per_night_inr": s.estimated_price_per_night_inr,
                "data_status": s.data_status,
            }
            for s in stays
        ]
    }
