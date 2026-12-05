from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from app.models.entities import (
    AccommodationRecord,
    Location,
    TouristAttraction,
    TouristDestination,
)
from app.providers.adapters import search_transport_options


def generate_personalized_itinerary(
    db: Session,
    origin_slug: str,
    destination_slug: str,
    days_count: int = 3,
    budget_inr: int = 10000,
    preferred_mode: str = "train",
    interests: Optional[List[str]] = None,
    passengers: int = 1,
) -> Dict[str, Any]:
    origin = db.query(Location).filter(Location.slug == origin_slug).first()
    dest = db.query(Location).filter(Location.slug == destination_slug).first()
    dest_guide = (
        db.query(TouristDestination)
        .filter(TouristDestination.slug == destination_slug)
        .first()
    )
    attractions = (
        db.query(TouristAttraction)
        .filter(TouristAttraction.destination_id == dest_guide.id)
        .all()
        if dest_guide
        else []
    )
    stays = (
        db.query(AccommodationRecord)
        .filter(AccommodationRecord.location_slug == destination_slug)
        .order_by(AccommodationRecord.estimated_price_per_night_inr.asc())
        .all()
    )
    transport_opts = search_transport_options(
        db,
        origin_slug,
        destination_slug,
        "2026-12-20",
        passengers=passengers,
        preferred_modes=[preferred_mode] if preferred_mode else None,
    )

    origin_name = origin.name if origin else origin_slug.title()
    dest_name = dest.name if dest else destination_slug.title()

    main_leg = transport_opts[0] if transport_opts else None
    leg_cost = (
        round((main_leg.price_min_inr + main_leg.price_max_inr) / 2)
        if main_leg and main_leg.price_max_inr > 0
        else 450
    )
    leg_dur = main_leg.duration_mins if main_leg else 300

    # Choose stay tier fitting budget
    nightly_budget_cap = max(800, int((budget_inr * 0.35) / max(1, days_count - 1)))
    chosen_stay = None
    for s in stays:
        if s.estimated_price_per_night_inr <= nightly_budget_cap:
            chosen_stay = s
    if not chosen_stay and stays:
        chosen_stay = stays[0]

    stay_cost = chosen_stay.estimated_price_per_night_inr if chosen_stay else 1500
    stay_name = chosen_stay.name if chosen_stay else f"{dest_name} Central Stay (Estimated)"

    # Filter attractions by interests if provided
    if interests:
        lowered = {i.lower() for i in interests}
        prioritized = [a for a in attractions if a.category.lower() in lowered]
        others = [a for a in attractions if a.category.lower() not in lowered]
        ordered_attractions = prioritized + others
    else:
        ordered_attractions = attractions

    days: List[Dict[str, Any]] = []
    attr_idx = 0

    for d in range(1, max(1, min(10, days_count)) + 1):
        activities: List[Dict[str, Any]] = []
        seq = 1

        if d == 1:
            activities.append(
                {
                    "sequence_order": seq,
                    "slot": "Morning",
                    "activity_type": "transport",
                    "title": f"Travel {origin_name} → {dest_name} via {main_leg.mode_label if main_leg else preferred_mode.title()}",
                    "description": (
                        f"{main_leg.service_name} ({main_leg.data_status.value}). "
                        f"Estimated travel duration ~{leg_dur // 60}h {leg_dur % 60}m."
                        if main_leg
                        else "Intercity transit segment (estimated)."
                    ),
                    "duration_mins": leg_dur,
                    "estimated_cost_inr": leg_cost,
                    "location_label": f"{origin_name} → {dest_name}",
                }
            )
            seq += 1
            activities.append(
                {
                    "sequence_order": seq,
                    "slot": "Afternoon",
                    "activity_type": "accommodation",
                    "title": f"Check-in: {stay_name}",
                    "description": "Settle in, refresh, and review local transport connections.",
                    "duration_mins": 60,
                    "estimated_cost_inr": stay_cost if days_count > 1 else 0,
                    "location_label": dest_name,
                }
            )
            seq += 1
        else:
            if attr_idx < len(ordered_attractions):
                a1 = ordered_attractions[attr_idx]
                attr_idx += 1
                activities.append(
                    {
                        "sequence_order": seq,
                        "slot": "Morning",
                        "activity_type": "attraction",
                        "title": f"Visit {a1.name}",
                        "description": f"{a1.description} ({a1.nearby_transport})",
                        "duration_mins": a1.suggested_duration_mins,
                        "estimated_cost_inr": (a1.entry_fee_inr or 100) * passengers,
                        "location_label": dest_name,
                    }
                )
                seq += 1

        # Lunch & local transfer
        local_foods = (dest_guide.local_foods if dest_guide and dest_guide.local_foods else ["Regional Thali & Filter Coffee"])
        activities.append(
            {
                "sequence_order": seq,
                "slot": "Afternoon",
                "activity_type": "food",
                "title": f"Local Cuisine Break — {local_foods[(d - 1) % len(local_foods)]}",
                "description": "Estimated meal expense + short auto/metro hop.",
                "duration_mins": 75,
                "estimated_cost_inr": 350 * passengers,
                "location_label": dest_name,
            }
        )
        seq += 1

        if attr_idx < len(ordered_attractions):
            a2 = ordered_attractions[attr_idx]
            attr_idx += 1
            activities.append(
                {
                    "sequence_order": seq,
                    "slot": "Evening",
                    "activity_type": "attraction",
                    "title": f"Explore {a2.name}",
                    "description": f"{a2.description} (Suggested duration: {a2.suggested_duration_mins} mins)",
                    "duration_mins": a2.suggested_duration_mins,
                    "estimated_cost_inr": (a2.entry_fee_inr or 80) * passengers,
                    "location_label": dest_name,
                }
            )
            seq += 1

        if d == days_count and days_count > 1:
            activities.append(
                {
                    "sequence_order": seq,
                    "slot": "Evening",
                    "activity_type": "transport",
                    "title": f"Return Journey {dest_name} → {origin_name}",
                    "description": "Estimated return transit segment. Verify departure timings on provider site.",
                    "duration_mins": leg_dur,
                    "estimated_cost_inr": leg_cost,
                    "location_label": f"{dest_name} → {origin_name}",
                }
            )
        elif d > 1 and d < days_count:
            activities.append(
                {
                    "sequence_order": seq,
                    "slot": "Night",
                    "activity_type": "accommodation",
                    "title": f"Overnight Stay: {stay_name}",
                    "description": "Rest and prepare for next day's exploration.",
                    "duration_mins": 480,
                    "estimated_cost_inr": stay_cost,
                    "location_label": dest_name,
                }
            )

        daily_cost = sum(act["estimated_cost_inr"] for act in activities)
        days.append(
            {
                "day_number": d,
                "theme_title": (
                    f"Arrival & Orientation in {dest_name}"
                    if d == 1
                    else f"Return & Wrap-up from {dest_name}"
                    if d == days_count
                    else f"Culture, Nature & Local Flavors — Day {d}"
                ),
                "estimated_daily_cost_inr": daily_cost,
                "activities": activities,
            }
        )

    estimated_total = sum(day["estimated_daily_cost_inr"] for day in days)

    return {
        "title": f"{days_count}-Day {origin_name} to {dest_name} AI Travel Plan",
        "origin_slug": origin_slug,
        "destination_slug": destination_slug,
        "days_count": days_count,
        "budget_inr": budget_inr,
        "estimated_total_inr": estimated_total,
        "within_budget": estimated_total <= budget_inr,
        "data_notice": "Transport, stay, and entry fee costs are illustrative/estimated figures until live providers are booked.",
        "days": days,
    }
