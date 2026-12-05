from datetime import datetime, timezone
from typing import List, Optional
from urllib.parse import urlparse
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.ai.assistant import process_ai_travel_query
from app.core.rate_limit import rate_limit_dependency, search_rate_limiter
from app.database.session import get_db
from app.models.entities import (
    AIConversation,
    AIConversationMessage,
    AccommodationRecord,
    BookingReference,
    Itinerary,
    ItineraryActivity,
    ItineraryDay,
    JourneyResult,
    JourneySearch,
    Location,
    Route,
    TouristAttraction,
    TouristDestination,
    TransportProvider,
    TransportSchedule,
    User,
)
from app.providers.adapters import (
    get_all_provider_health_reports,
    search_transport_options,
)
from app.recommendation.engine import (
    RecommendationWeights,
    evaluate_and_rank_journeys,
)
from app.routing.multimodal import get_or_generate_multimodal_routes
from app.schemas.api import (
    AIChatRequest,
    BookingRedirectRequest,
    ItineraryGenerateRequest,
    ItineraryUpdateRequest,
    JourneySearchRequest,
    RoutePlanRequest,
)
from app.security.auth import ensure_owner_or_admin, get_current_user, get_optional_user
from app.services.budget_service import BudgetOptimizeRequest, optimize_trip_budget
from app.services.itinerary_service import generate_personalized_itinerary

router = APIRouter(tags=["Travel Intelligence"])


@router.get("/locations/search")
def search_locations(
    q: str = Query(default="", max_length=80),
    db: Session = Depends(get_db),
):
    query = db.query(Location)
    if q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            Location.name.ilike(pattern) | Location.state.ilike(pattern) | Location.slug.ilike(pattern)
        )
    locs = query.order_by(Location.popularity_score.desc()).limit(20).all()
    return {
        "locations": [
            {
                "id": l.id,
                "slug": l.slug,
                "name": l.name,
                "state": l.state,
                "country": l.country,
                "latitude": l.latitude,
                "longitude": l.longitude,
                "has_rail_hub": l.has_rail_hub,
                "has_bus_hub": l.has_bus_hub,
                "has_airport": l.has_airport,
                "has_metro": l.has_metro,
                "has_ferry": l.has_ferry,
            }
            for l in locs
        ]
    }


def _weights_for_profile(profile: str, custom: Optional[RecommendationWeights]) -> RecommendationWeights:
    if custom:
        return custom
    presets = {
        "cheapest": RecommendationWeights(cost=0.65, duration=0.15, convenience=0.10, transfers=0.10),
        "fastest": RecommendationWeights(cost=0.15, duration=0.60, convenience=0.15, transfers=0.10),
        "comfort": RecommendationWeights(cost=0.15, duration=0.25, convenience=0.45, transfers=0.15),
        "balanced": RecommendationWeights(cost=0.40, duration=0.30, convenience=0.20, transfers=0.10),
    }
    return presets.get(profile, presets["balanced"])


@router.post("/journeys/search", dependencies=[Depends(rate_limit_dependency(search_rate_limiter))])
def search_journeys(
    payload: JourneySearchRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    if payload.origin_slug == payload.destination_slug:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Starting location and destination must be different.",
        )
    total_pax = payload.passengers_adults + payload.passengers_children
    options = search_transport_options(
        db=db,
        origin_slug=payload.origin_slug,
        destination_slug=payload.destination_slug,
        travel_date=payload.departure_date,
        passengers=total_pax,
        preferred_modes=payload.preferred_modes,
    )
    if not options:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or both selected locations were not found in the supported catalog.",
        )

    # Apply optional filters
    filtered = []
    for opt in options:
        if payload.max_price_inr is not None and opt.price_max_inr > payload.max_price_inr:
            continue
        if payload.max_duration_mins is not None and opt.duration_mins > payload.max_duration_mins:
            continue
        if payload.max_transfers is not None and opt.transfers_count > payload.max_transfers:
            continue
        filtered.append(opt)

    weights = _weights_for_profile(payload.preference_profile, payload.weights)
    rec = evaluate_and_rank_journeys(filtered, weights=weights, budget_inr=payload.budget_inr)

    # Sort ranked options according to user sort_by
    ranked = list(rec.ranked_options)
    if payload.sort_by == "price_asc":
        ranked.sort(
            key=lambda r: (
                r.option.price_min_inr if r.option.price_max_inr > 0 else 10**9,
                r.option.duration_mins,
            )
        )
    elif payload.sort_by == "duration_asc":
        ranked.sort(key=lambda r: r.option.duration_mins)
    elif payload.sort_by == "transfers_asc":
        ranked.sort(key=lambda r: (r.option.transfers_count, r.option.duration_mins))

    # Persist search history cleanly
    search_row = JourneySearch(
        user_id=current_user.id if current_user else None,
        origin_slug=payload.origin_slug,
        destination_slug=payload.destination_slug,
        departure_date=payload.departure_date,
        return_date=payload.return_date,
        passengers_adults=payload.passengers_adults,
        passengers_children=payload.passengers_children,
        budget_inr=payload.budget_inr,
        preferred_modes=payload.preferred_modes or [],
        preference_profile=payload.preference_profile,
    )
    db.add(search_row)
    db.flush()
    for r in ranked[:10]:
        db.add(
            JourneyResult(
                search_id=search_row.id,
                mode_code=r.option.mode_code,
                provider_name=r.option.provider_name,
                service_name=r.option.service_name,
                price_min_inr=r.option.price_min_inr,
                price_max_inr=r.option.price_max_inr,
                duration_mins=r.option.duration_mins,
                transfers_count=r.option.transfers_count,
                score=r.total_score,
                recommendation_category=", ".join(r.badges) if r.badges else None,
                data_status=r.option.data_status.value,
            )
        )
    db.commit()

    return {
        "search_id": search_row.id,
        "origin_slug": payload.origin_slug,
        "destination_slug": payload.destination_slug,
        "departure_date": payload.departure_date,
        "return_date": payload.return_date,
        "passengers": total_pax,
        "data_notice": "Demonstration and estimated transport options shown; live operator APIs require authorized partner credentials.",
        "cheapest": rec.cheapest,
        "fastest": rec.fastest,
        "fewest_transfers": rec.fewest_transfers,
        "most_convenient": rec.most_convenient,
        "best_overall": rec.best_overall,
        "ai_summary_text": rec.ai_summary_text,
        "results": ranked,
        "excluded_options": rec.excluded_options,
    }


@router.post("/journeys/compare", dependencies=[Depends(rate_limit_dependency(search_rate_limiter))])
def compare_journeys(
    payload: JourneySearchRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    return search_journeys(payload, db, current_user)


@router.get("/journeys/{journey_id}")
def get_journey_details(journey_id: str, db: Session = Depends(get_db)):
    sched = db.query(TransportSchedule).filter(TransportSchedule.id == journey_id).first()
    if sched:
        prov = (
            db.query(TransportProvider)
            .filter(TransportProvider.code == sched.provider_code)
            .first()
        )
        return {
            "id": sched.id,
            "mode_code": sched.mode_code,
            "provider_code": sched.provider_code,
            "provider_name": prov.name if prov else sched.provider_code,
            "service_name": sched.service_name,
            "origin_slug": sched.origin_slug,
            "destination_slug": sched.destination_slug,
            "departure_time": sched.departure_time,
            "arrival_time": sched.arrival_time,
            "duration_mins": sched.duration_mins,
            "distance_km": sched.distance_km,
            "price_min_inr": sched.price_min_inr,
            "price_max_inr": sched.price_max_inr,
            "additional_fees_inr": sched.additional_fees_inr,
            "transfers_count": sched.transfers_count,
            "availability_status": sched.availability_status,
            "highlight_tag": sched.highlight_tag,
            "booking_url": prov.booking_base_url if prov else "https://www.irctc.co.in",
            "data_status": sched.data_status,
            "source_name": sched.source_name,
            "last_updated": sched.data_freshness.isoformat() if sched.data_freshness else None,
        }
    res = db.query(JourneyResult).filter(JourneyResult.id == journey_id).first()
    if res:
        return res
    if journey_id.startswith("est-"):
        parts = journey_id.split("-")
        if len(parts) >= 4:
            mode_code, orig, dest = parts[1], parts[2], parts[3]
            opts = search_transport_options(db, orig, dest, "2026-12-20", preferred_modes=[mode_code])
            if opts:
                return opts[0]
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Journey record not found.",
    )


@router.get("/routes/{route_id}")
def get_route_detail(route_id: str, db: Session = Depends(get_db)):
    route = db.query(Route).filter(Route.id == route_id).first()
    if route:
        return {
            "id": route.id,
            "title": route.title,
            "origin_slug": route.origin_slug,
            "destination_slug": route.destination_slug,
            "is_multimodal": route.is_multimodal,
            "distance_km": route.distance_km,
            "total_duration_mins": route.total_duration_mins,
            "estimated_total_cost_inr": route.estimated_total_cost_inr,
            "transfers_count": route.transfers_count,
            "is_schematic_demo": route.is_schematic_demo,
            "feasibility_verified": route.feasibility_verified,
            "data_status": route.data_status,
            "segments": [
                {
                    "sequence_order": s.sequence_order,
                    "mode_code": s.mode_code,
                    "from_label": s.from_label,
                    "to_label": s.to_label,
                    "from_lat": s.from_lat,
                    "from_lng": s.from_lng,
                    "to_lat": s.to_lat,
                    "to_lng": s.to_lng,
                    "duration_mins": s.duration_mins,
                    "distance_km": s.distance_km,
                    "estimated_cost_inr": s.estimated_cost_inr,
                    "transfer_wait_mins": s.transfer_wait_mins,
                    "notes": s.notes,
                }
                for s in route.segments
            ],
        }
    if route_id.startswith("schematic-"):
        parts = route_id.split("-")
        if len(parts) >= 4:
            orig, dest = parts[2], parts[3]
            routes = get_or_generate_multimodal_routes(db, orig, dest)
            for r in routes:
                if r["id"] == route_id:
                    return r
    raise HTTPException(status_code=404, detail="Route not found.")


@router.get("/attractions/{attraction_id}")
def get_attraction_detail(attraction_id: str, db: Session = Depends(get_db)):
    a = db.query(TouristAttraction).filter(TouristAttraction.id == attraction_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Attraction not found.")
    return {
        "id": a.id,
        "destination_slug": a.destination.slug,
        "destination_title": a.destination.title,
        "name": a.name,
        "category": a.category,
        "description": a.description,
        "entry_fee_inr": a.entry_fee_inr,
        "entry_fee_note": a.entry_fee_note,
        "opening_hours_note": a.opening_hours_note,
        "suggested_duration_mins": a.suggested_duration_mins,
        "latitude": a.latitude,
        "longitude": a.longitude,
        "distance_from_center_km": a.distance_from_center_km,
        "accessibility_note": a.accessibility_note,
        "nearby_transport": a.nearby_transport,
        "image_path": a.image_path,
        "data_status": a.data_status,
        "source_name": a.source_name,
    }


@router.post("/routes/plan")
def plan_multimodal_routes(payload: RoutePlanRequest, db: Session = Depends(get_db)):
    if payload.origin_slug == payload.destination_slug:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Origin and destination must differ for multimodal routing.",
        )
    routes = get_or_generate_multimodal_routes(
        db,
        payload.origin_slug,
        payload.destination_slug,
        preferred_combo=payload.preferred_combo,
    )
    if not routes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Could not generate route for specified locations.",
        )
    return {
        "origin_slug": payload.origin_slug,
        "destination_slug": payload.destination_slug,
        "notice": "Schematic demonstration and distance-estimated routes; verify live transfer connections before travel.",
        "routes": routes,
    }


@router.post("/recommendations")
def compute_recommendations(payload: JourneySearchRequest, db: Session = Depends(get_db)):
    options = search_transport_options(
        db,
        payload.origin_slug,
        payload.destination_slug,
        payload.departure_date,
        passengers=payload.passengers_adults + payload.passengers_children,
        preferred_modes=payload.preferred_modes,
    )
    weights = _weights_for_profile(payload.preference_profile, payload.weights)
    return evaluate_and_rank_journeys(options, weights=weights, budget_inr=payload.budget_inr)


@router.post("/budget/optimize")
def budget_optimize(payload: BudgetOptimizeRequest):
    return optimize_trip_budget(payload)


@router.get("/destinations")
def list_destinations(
    category: Optional[str] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(TouristDestination)
    if category and category.lower() != "all":
        query = query.filter(TouristDestination.category.ilike(f"%{category}%"))
    if q and q.strip():
        query = query.filter(
            TouristDestination.title.ilike(f"%{q.strip()}%")
            | TouristDestination.description.ilike(f"%{q.strip()}%")
        )
    items = query.all()
    return {
        "destinations": [
            {
                "id": d.id,
                "slug": d.slug,
                "title": d.title,
                "tagline": d.tagline,
                "description": d.description,
                "category": d.category,
                "best_season": d.best_season,
                "avg_daily_budget_inr": d.avg_daily_budget_inr,
                "image_path": d.image_path,
                "local_foods": d.local_foods,
                "travel_tips": d.travel_tips,
                "data_status": d.data_status,
                "latitude": d.location.latitude if d.location else None,
                "longitude": d.location.longitude if d.location else None,
                "attractions_count": len(d.attractions),
            }
            for d in items
        ]
    }


@router.get("/destinations/{slug_or_id}")
def get_destination_detail(slug_or_id: str, db: Session = Depends(get_db)):
    dest = (
        db.query(TouristDestination)
        .filter((TouristDestination.slug == slug_or_id) | (TouristDestination.id == slug_or_id))
        .first()
    )
    if not dest:
        raise HTTPException(status_code=404, detail="Destination not found.")
    return {
        "id": dest.id,
        "slug": dest.slug,
        "title": dest.title,
        "tagline": dest.tagline,
        "description": dest.description,
        "category": dest.category,
        "best_season": dest.best_season,
        "avg_daily_budget_inr": dest.avg_daily_budget_inr,
        "image_path": dest.image_path,
        "local_foods": dest.local_foods,
        "travel_tips": dest.travel_tips,
        "data_status": dest.data_status,
        "source_name": dest.source_name,
        "latitude": dest.location.latitude if dest.location else None,
        "longitude": dest.location.longitude if dest.location else None,
        "attractions": [
            {
                "id": a.id,
                "name": a.name,
                "category": a.category,
                "description": a.description,
                "entry_fee_inr": a.entry_fee_inr,
                "entry_fee_note": a.entry_fee_note,
                "opening_hours_note": a.opening_hours_note,
                "suggested_duration_mins": a.suggested_duration_mins,
                "latitude": a.latitude,
                "longitude": a.longitude,
                "distance_from_center_km": a.distance_from_center_km,
                "accessibility_note": a.accessibility_note,
                "nearby_transport": a.nearby_transport,
                "image_path": a.image_path,
                "data_status": a.data_status,
            }
            for a in dest.attractions
        ],
    }


@router.get("/attractions")
def list_attractions(
    destination: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(TouristAttraction).join(TouristDestination)
    if destination:
        query = query.filter(TouristDestination.slug == destination)
    if category and category.lower() != "all":
        query = query.filter(TouristAttraction.category.ilike(f"%{category}%"))
    items = query.all()
    return {
        "attractions": [
            {
                "id": a.id,
                "destination_slug": a.destination.slug,
                "destination_title": a.destination.title,
                "name": a.name,
                "category": a.category,
                "description": a.description,
                "entry_fee_inr": a.entry_fee_inr,
                "entry_fee_note": a.entry_fee_note,
                "opening_hours_note": a.opening_hours_note,
                "suggested_duration_mins": a.suggested_duration_mins,
                "distance_from_center_km": a.distance_from_center_km,
                "accessibility_note": a.accessibility_note,
                "nearby_transport": a.nearby_transport,
                "image_path": a.image_path,
                "data_status": a.data_status,
            }
            for a in items
        ]
    }


@router.get("/accommodation/search")
def search_accommodation(
    destination: Optional[str] = None,
    tier: Optional[str] = None,
    max_price_inr: Optional[int] = None,
    db: Session = Depends(get_db),
):
    query = db.query(AccommodationRecord)
    if destination:
        query = query.filter(AccommodationRecord.location_slug == destination)
    if tier and tier.lower() != "all":
        query = query.filter(AccommodationRecord.tier == tier.lower())
    if max_price_inr is not None:
        query = query.filter(AccommodationRecord.estimated_price_per_night_inr <= max_price_inr)
    stays = query.order_by(AccommodationRecord.estimated_price_per_night_inr.asc()).all()
    return {
        "notice": "Illustrative demonstration accommodation records; live room rates and guest reviews require authorized partner integration.",
        "accommodations": [
            {
                "id": s.id,
                "location_slug": s.location_slug,
                "name": s.name,
                "accommodation_type": s.accommodation_type,
                "tier": s.tier,
                "estimated_price_per_night_inr": s.estimated_price_per_night_inr,
                "currency_code": s.currency_code,
                "distance_to_center_km": s.distance_to_center_km,
                "amenities": s.amenities,
                "provider_name": s.provider_name,
                "booking_redirect_url": s.booking_redirect_url,
                "image_path": s.image_path,
                "rating_note": s.rating_note,
                "data_status": s.data_status,
            }
            for s in stays
        ],
    }


@router.get("/accommodation/{stay_id}")
def get_accommodation_detail(stay_id: str, db: Session = Depends(get_db)):
    s = db.query(AccommodationRecord).filter(AccommodationRecord.id == stay_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Accommodation not found.")
    return {
        "id": s.id,
        "location_slug": s.location_slug,
        "name": s.name,
        "accommodation_type": s.accommodation_type,
        "tier": s.tier,
        "estimated_price_per_night_inr": s.estimated_price_per_night_inr,
        "currency_code": s.currency_code,
        "distance_to_center_km": s.distance_to_center_km,
        "amenities": s.amenities,
        "provider_name": s.provider_name,
        "booking_redirect_url": s.booking_redirect_url,
        "image_path": s.image_path,
        "rating_note": s.rating_note,
        "data_status": s.data_status,
        "data_freshness": s.data_freshness.isoformat() if s.data_freshness else None,
    }


@router.post("/itineraries/generate")
def generate_itinerary(
    payload: ItineraryGenerateRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    plan = generate_personalized_itinerary(
        db=db,
        origin_slug=payload.origin_slug,
        destination_slug=payload.destination_slug,
        days_count=payload.days_count,
        budget_inr=payload.budget_inr,
        preferred_mode=payload.preferred_mode,
        interests=payload.interests,
        passengers=payload.passengers,
    )
    if payload.save:
        saved = _persist_itinerary(db, plan, current_user.id if current_user else None)
        plan["id"] = saved.id
    return plan


def _persist_itinerary(db: Session, plan: dict, user_id: Optional[str]) -> Itinerary:
    itin = Itinerary(
        user_id=user_id,
        title=plan["title"],
        origin_slug=plan["origin_slug"],
        destination_slug=plan["destination_slug"],
        days_count=plan["days_count"],
        budget_inr=plan["budget_inr"],
        estimated_total_inr=plan["estimated_total_inr"],
    )
    db.add(itin)
    db.flush()
    for day_data in plan["days"]:
        day = ItineraryDay(
            itinerary_id=itin.id,
            day_number=day_data["day_number"],
            theme_title=day_data["theme_title"],
            estimated_daily_cost_inr=day_data["estimated_daily_cost_inr"],
        )
        db.add(day)
        db.flush()
        for act in day_data["activities"]:
            db.add(
                ItineraryActivity(
                    day_id=day.id,
                    sequence_order=act["sequence_order"],
                    slot=act.get("slot", "Morning"),
                    activity_type=act.get("activity_type", "attraction"),
                    title=act["title"],
                    description=act.get("description", ""),
                    duration_mins=act.get("duration_mins", 60),
                    estimated_cost_inr=act.get("estimated_cost_inr", 0),
                    location_label=act.get("location_label", ""),
                )
            )
    db.commit()
    db.refresh(itin)
    return itin


@router.get("/itineraries")
def list_itineraries(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(Itinerary)
        .filter(Itinerary.user_id == current_user.id)
        .order_by(Itinerary.updated_at.desc())
        .all()
    )
    return {"itineraries": [_serialize_itinerary(r) for r in rows]}


@router.post("/itineraries", status_code=status.HTTP_201_CREATED)
def save_itinerary(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    saved = _persist_itinerary(db, payload, current_user.id)
    return _serialize_itinerary(saved)


@router.get("/itineraries/{itinerary_id}")
def get_itinerary(
    itinerary_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    itin = db.query(Itinerary).filter(Itinerary.id == itinerary_id).first()
    if not itin:
        raise HTTPException(status_code=404, detail="Itinerary not found.")
    ensure_owner_or_admin(itin.user_id, current_user)
    return _serialize_itinerary(itin)


@router.patch("/itineraries/{itinerary_id}")
def update_itinerary(
    itinerary_id: str,
    payload: ItineraryUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    itin = db.query(Itinerary).filter(Itinerary.id == itinerary_id).first()
    if not itin:
        raise HTTPException(status_code=404, detail="Itinerary not found.")
    ensure_owner_or_admin(itin.user_id, current_user)
    if payload.title:
        itin.title = payload.title
    if payload.days is not None:
        for existing_day in list(itin.days):
            db.delete(existing_day)
        db.flush()
        total = 0
        for d in payload.days:
            acts = d.get("activities", [])
            day_cost = sum(int(a.get("estimated_cost_inr", 0)) for a in acts)
            total += day_cost
            day_row = ItineraryDay(
                itinerary_id=itin.id,
                day_number=d["day_number"],
                theme_title=d.get("theme_title", f"Day {d['day_number']}"),
                estimated_daily_cost_inr=day_cost,
            )
            db.add(day_row)
            db.flush()
            for idx, a in enumerate(acts, start=1):
                db.add(
                    ItineraryActivity(
                        day_id=day_row.id,
                        sequence_order=idx,
                        slot=a.get("slot", "Morning"),
                        activity_type=a.get("activity_type", "attraction"),
                        title=a.get("title", "Activity"),
                        description=a.get("description", ""),
                        duration_mins=int(a.get("duration_mins", 60)),
                        estimated_cost_inr=int(a.get("estimated_cost_inr", 0)),
                        location_label=a.get("location_label", ""),
                    )
                )
        itin.estimated_total_inr = total
    db.commit()
    db.refresh(itin)
    return _serialize_itinerary(itin)


def _serialize_itinerary(itin: Itinerary) -> dict:
    return {
        "id": itin.id,
        "title": itin.title,
        "origin_slug": itin.origin_slug,
        "destination_slug": itin.destination_slug,
        "days_count": itin.days_count,
        "budget_inr": itin.budget_inr,
        "estimated_total_inr": itin.estimated_total_inr,
        "days": [
            {
                "id": d.id,
                "day_number": d.day_number,
                "theme_title": d.theme_title,
                "estimated_daily_cost_inr": d.estimated_daily_cost_inr,
                "activities": [
                    {
                        "id": a.id,
                        "sequence_order": a.sequence_order,
                        "slot": a.slot,
                        "activity_type": a.activity_type,
                        "title": a.title,
                        "description": a.description,
                        "duration_mins": a.duration_mins,
                        "estimated_cost_inr": a.estimated_cost_inr,
                        "location_label": a.location_label,
                    }
                    for a in d.activities
                ],
            }
            for d in itin.days
        ],
    }


@router.post("/ai/chat", dependencies=[Depends(rate_limit_dependency(search_rate_limiter))])
def ai_chat(
    payload: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    result = process_ai_travel_query(
        db=db,
        message=payload.message,
        language=payload.language,
        context_origin=payload.context_origin,
        context_destination=payload.context_destination,
    )

    conv: Optional[AIConversation] = None
    if payload.conversation_id:
        conv = db.query(AIConversation).filter(AIConversation.id == payload.conversation_id).first()
    if not conv:
        conv = AIConversation(
            user_id=current_user.id if current_user else None,
            title=payload.message[:80],
            language=payload.language,
        )
        db.add(conv)
        db.flush()

    db.add(
        AIConversationMessage(
            conversation_id=conv.id,
            role="user",
            content=payload.message,
        )
    )
    db.add(
        AIConversationMessage(
            conversation_id=conv.id,
            role="assistant",
            content=result["reply"],
            structured_payload=result["structured_payload"],
        )
    )
    db.commit()

    return {
        "conversation_id": conv.id,
        "reply": result["reply"],
        "language": result["language"],
        "extracted_context": result["extracted_context"],
        "structured_payload": result["structured_payload"],
    }


@router.get("/ai/conversations")
def list_ai_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    convs = (
        db.query(AIConversation)
        .filter(AIConversation.user_id == current_user.id)
        .order_by(AIConversation.updated_at.desc())
        .all()
    )
    return {
        "conversations": [
            {
                "id": c.id,
                "title": c.title,
                "language": c.language,
                "updated_at": c.updated_at.isoformat(),
                "message_count": len(c.messages),
            }
            for c in convs
        ]
    }


@router.get("/ai/conversations/{conversation_id}")
def get_ai_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = db.query(AIConversation).filter(AIConversation.id == conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    ensure_owner_or_admin(conv.user_id, current_user)
    return {
        "id": conv.id,
        "title": conv.title,
        "language": conv.language,
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "structured_payload": m.structured_payload,
                "created_at": m.created_at.isoformat(),
            }
            for m in conv.messages
        ],
    }


@router.get("/live/status")
def live_travel_intelligence():
    reports = get_all_provider_health_reports()
    any_live = any(r.configured for r in reports)
    return {
        "overall_status": "PARTIAL_LIVE" if any_live else "INTEGRATION_PENDING",
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "notice": (
            "Live partner feeds are partially active."
            if any_live
            else "No live external transport, traffic, or weather API keys are configured. BON VOYAGE never fabricates live delays or seat availability."
        ),
        "providers": reports,
    }


@router.post("/bookings/redirect")
def prepare_booking_redirect(
    payload: BookingRedirectRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    provider = (
        db.query(TransportProvider)
        .filter(TransportProvider.code == payload.provider_code)
        .first()
    )
    target_url = payload.target_url or (
        provider.booking_base_url if provider else "https://www.irctc.co.in"
    )
    parsed = urlparse(target_url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid external booking redirect URL.",
        )

    ref = BookingReference(
        user_id=current_user.id if current_user else None,
        provider_code=payload.provider_code,
        provider_name=provider.name if provider else payload.provider_code,
        journey_summary=payload.journey_summary,
        estimated_price_inr=payload.estimated_price_inr,
        redirect_url=target_url,
        status="redirect_prepared",
    )
    db.add(ref)
    db.commit()
    db.refresh(ref)

    return {
        "reference_id": ref.id,
        "provider_name": ref.provider_name,
        "journey_summary": ref.journey_summary,
        "estimated_price_inr": ref.estimated_price_inr,
        "destination_website": parsed.netloc,
        "redirect_url": target_url,
        "status": "redirect_prepared",
        "notice": (
            "You are leaving BON VOYAGE to complete your reservation on the authorized "
            "provider's website. BON VOYAGE does not issue tickets or process payments directly."
        ),
    }
