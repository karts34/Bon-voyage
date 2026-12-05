from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import (
    FavouriteDestination,
    JourneySearch,
    Notification,
    SavedTrip,
    User,
    UserActivity,
)
from app.schemas.api import ProfileUpdateRequest, TripCreateRequest, TripUpdateRequest
from app.security.auth import ensure_owner_or_admin, get_current_user

router = APIRouter(tags=["Personal Account"])


@router.get("/trips")
def list_trips(
    status_filter: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(SavedTrip).filter(SavedTrip.user_id == current_user.id)
    if status_filter and status_filter != "all":
        query = query.filter(SavedTrip.status == status_filter)
    trips = query.order_by(SavedTrip.updated_at.desc()).all()
    return {
        "trips": [
            {
                "id": t.id,
                "title": t.title,
                "origin_slug": t.origin_slug,
                "destination_slug": t.destination_slug,
                "departure_date": t.departure_date,
                "return_date": t.return_date,
                "passengers": t.passengers,
                "status": t.status,
                "estimated_total_inr": t.estimated_total_inr,
                "selected_mode": t.selected_mode,
                "notes": t.notes,
                "created_at": t.created_at.isoformat(),
            }
            for t in trips
        ]
    }


@router.post("/trips", status_code=status.HTTP_201_CREATED)
def create_trip(
    payload: TripCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = SavedTrip(
        user_id=current_user.id,
        title=payload.title,
        origin_slug=payload.origin_slug,
        destination_slug=payload.destination_slug,
        departure_date=payload.departure_date,
        return_date=payload.return_date,
        passengers=payload.passengers,
        status=payload.status,
        estimated_total_inr=payload.estimated_total_inr,
        selected_mode=payload.selected_mode,
        notes=payload.notes,
    )
    db.add(trip)
    db.add(
        UserActivity(
            user_id=current_user.id,
            action="trip_saved",
            details={"title": payload.title, "destination": payload.destination_slug},
        )
    )
    db.commit()
    db.refresh(trip)
    return {"id": trip.id, "title": trip.title, "status": trip.status}


@router.get("/trips/{trip_id}")
def get_trip(
    trip_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(SavedTrip).filter(SavedTrip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    ensure_owner_or_admin(trip.user_id, current_user)
    return {
        "id": trip.id,
        "title": trip.title,
        "origin_slug": trip.origin_slug,
        "destination_slug": trip.destination_slug,
        "departure_date": trip.departure_date,
        "return_date": trip.return_date,
        "passengers": trip.passengers,
        "status": trip.status,
        "estimated_total_inr": trip.estimated_total_inr,
        "selected_mode": trip.selected_mode,
        "notes": trip.notes,
        "segments": [
            {
                "id": s.id,
                "mode_code": s.mode_code,
                "provider_name": s.provider_name,
                "from_location": s.from_location,
                "to_location": s.to_location,
                "departure_time": s.departure_time,
                "arrival_time": s.arrival_time,
                "estimated_cost_inr": s.estimated_cost_inr,
                "data_status": s.data_status,
            }
            for s in trip.segments
        ],
    }


@router.patch("/trips/{trip_id}")
def update_trip(
    trip_id: str,
    payload: TripUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(SavedTrip).filter(SavedTrip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    ensure_owner_or_admin(trip.user_id, current_user)
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(trip, field, val)
    db.commit()
    db.refresh(trip)
    return {"id": trip.id, "title": trip.title, "status": trip.status}


@router.delete("/trips/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip(
    trip_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = db.query(SavedTrip).filter(SavedTrip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    ensure_owner_or_admin(trip.user_id, current_user)
    db.delete(trip)
    db.commit()


@router.get("/favourites")
def list_favourites(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    favs = (
        db.query(FavouriteDestination)
        .filter(FavouriteDestination.user_id == current_user.id)
        .all()
    )
    return {"favourites": [f.destination_slug for f in favs]}


@router.post("/favourites/{destination_slug}", status_code=status.HTTP_201_CREATED)
def add_favourite(
    destination_slug: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = (
        db.query(FavouriteDestination)
        .filter(
            FavouriteDestination.user_id == current_user.id,
            FavouriteDestination.destination_slug == destination_slug,
        )
        .first()
    )
    if not existing:
        db.add(
            FavouriteDestination(
                user_id=current_user.id,
                destination_slug=destination_slug,
            )
        )
        db.commit()
    return {"destination_slug": destination_slug, "saved": True}


@router.delete("/favourites/{destination_slug}", status_code=status.HTTP_204_NO_CONTENT)
def remove_favourite(
    destination_slug: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = (
        db.query(FavouriteDestination)
        .filter(
            FavouriteDestination.user_id == current_user.id,
            FavouriteDestination.destination_slug == destination_slug,
        )
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()


@router.get("/searches/recent")
def recent_searches(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(JourneySearch)
        .filter(JourneySearch.user_id == current_user.id)
        .order_by(JourneySearch.created_at.desc())
        .limit(20)
        .all()
    )
    return {
        "searches": [
            {
                "id": s.id,
                "origin_slug": s.origin_slug,
                "destination_slug": s.destination_slug,
                "departure_date": s.departure_date,
                "passengers": s.passengers_adults + s.passengers_children,
                "budget_inr": s.budget_inr,
                "created_at": s.created_at.isoformat(),
            }
            for s in rows
        ]
    }


@router.get("/profile")
def get_profile(current_user: User = Depends(get_current_user)):
    prof = current_user.profile
    pref = current_user.preferences
    return {
        "id": current_user.id,
        "email": current_user.email,
        "role": current_user.role_name,
        "is_verified": current_user.is_verified,
        "full_name": prof.full_name if prof else "Traveler",
        "phone_optional": prof.phone_optional if prof else None,
        "home_city": prof.home_city if prof else "Chennai",
        "preferred_language": prof.preferred_language if prof else "en",
        "currency_code": prof.currency_code if prof else "INR",
        "onboarding_completed": prof.onboarding_completed if prof else False,
        "favourite_modes": pref.favourite_modes if pref else [],
        "saved_locations": pref.saved_locations if pref else [],
        "travel_style": pref.travel_style if pref else "balanced",
        "notify_price_alerts": pref.notify_price_alerts if pref else True,
        "notify_disruptions": pref.notify_disruptions if pref else True,
        "notify_trip_reminders": pref.notify_trip_reminders if pref else True,
    }


@router.patch("/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    prof = current_user.profile
    pref = current_user.preferences
    data = payload.model_dump(exclude_unset=True)

    for k in ("full_name", "phone_optional", "home_city", "preferred_language", "onboarding_completed"):
        if k in data and prof:
            setattr(prof, k, data[k])
    for k in (
        "favourite_modes",
        "saved_locations",
        "travel_style",
        "notify_price_alerts",
        "notify_disruptions",
        "notify_trip_reminders",
    ):
        if k in data and pref:
            setattr(pref, k, data[k])

    db.commit()
    return get_profile(current_user)


@router.get("/profile/export")
def export_account_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trips = db.query(SavedTrip).filter(SavedTrip.user_id == current_user.id).all()
    searches = db.query(JourneySearch).filter(JourneySearch.user_id == current_user.id).all()
    return {
        "profile": get_profile(current_user),
        "saved_trips": [
            {"id": t.id, "title": t.title, "origin": t.origin_slug, "destination": t.destination_slug, "status": t.status}
            for t in trips
        ],
        "recent_searches_count": len(searches),
    }


@router.delete("/profile", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db.delete(current_user)
    db.commit()


@router.get("/notifications")
def list_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notes = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )
    return {
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "category": n.category,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat(),
            }
            for n in notes
        ]
    }


@router.patch("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    note = db.query(Notification).filter(Notification.id == notification_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Notification not found.")
    ensure_owner_or_admin(note.user_id, current_user)
    note.is_read = True
    db.commit()
    return {"id": note.id, "is_read": True}
