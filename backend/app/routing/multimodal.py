from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from app.models.entities import Location, Route, RouteSegment
from app.providers.adapters import haversine_km

MIN_TRANSFER_MINUTES: Dict[str, int] = {
    "train->metro": 12,
    "train->taxi": 10,
    "train->auto": 8,
    "bus->auto": 8,
    "bus->metro": 10,
    "flight->taxi": 25,
    "flight->metro": 25,
    "walking->metro": 5,
    "walking->bus": 5,
    "car->metro": 10,
}

MAX_WALK_KM = 2.5


def validate_route_feasibility(segments: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Validate transfer connection times, walking distances, and segment ordering."""
    warnings: List[str] = []
    feasible = True

    for idx, seg in enumerate(segments):
        if seg.get("mode_code") == "walking" and seg.get("distance_km", 0) > MAX_WALK_KM:
            feasible = False
            warnings.append(
                f"Walking segment '{seg.get('from_label')} → {seg.get('to_label')}' exceeds {MAX_WALK_KM} km comfort limit."
            )
        if idx > 0:
            prev_mode = segments[idx - 1].get("mode_code", "")
            curr_mode = seg.get("mode_code", "")
            pair = f"{prev_mode}->{curr_mode}"
            min_wait = MIN_TRANSFER_MINUTES.get(pair, 5)
            actual_wait = seg.get("transfer_wait_mins", 0)
            if actual_wait < min_wait:
                feasible = False
                warnings.append(
                    f"Transfer {prev_mode} → {curr_mode} has {actual_wait}m buffer (minimum recommended: {min_wait}m)."
                )

    return {"feasible": feasible, "warnings": warnings}


def get_or_generate_multimodal_routes(
    db: Session,
    origin_slug: str,
    destination_slug: str,
    preferred_combo: Optional[str] = None,
) -> List[Dict[str, Any]]:
    seeded_routes = (
        db.query(Route)
        .filter(
            Route.origin_slug == origin_slug,
            Route.destination_slug == destination_slug,
        )
        .all()
    )

    if seeded_routes:
        output = []
        for route in seeded_routes:
            segs = [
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
            ]
            validation = validate_route_feasibility(segs)
            output.append(
                {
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
                    "feasibility_verified": validation["feasible"],
                    "feasibility_warnings": validation["warnings"],
                    "data_status": route.data_status,
                    "segments": segs,
                }
            )
        return output

    origin = db.query(Location).filter(Location.slug == origin_slug).first()
    dest = db.query(Location).filter(Location.slug == destination_slug).first()
    if not origin or not dest or origin_slug == destination_slug:
        return []

    straight_km = haversine_km(origin.latitude, origin.longitude, dest.latitude, dest.longitude)
    road_km = round(straight_km * 1.24, 1)
    mid_lat = round((origin.latitude + dest.latitude) / 2, 4)
    mid_lng = round((origin.longitude + dest.longitude) / 2, 4)

    combos = []

    # Combination 1: Train + Local Last-Mile (Metro/Taxi)
    if origin.has_rail_hub and dest.has_rail_hub:
        last_mile_mode = "metro" if dest.has_metro else "taxi"
        last_mile_cost = 40 if dest.has_metro else 180
        last_mile_dur = 22 if dest.has_metro else 18
        main_dur = max(60, int(road_km / 58 * 60))
        main_cost = max(140, int(road_km * 0.75))
        segs = [
            {
                "sequence_order": 1,
                "mode_code": "auto",
                "from_label": f"{origin.name} City Center",
                "to_label": f"{origin.name} Railway Junction",
                "from_lat": origin.latitude,
                "from_lng": origin.longitude,
                "to_lat": round(origin.latitude + 0.012, 4),
                "to_lng": round(origin.longitude + 0.012, 4),
                "duration_mins": 15,
                "distance_km": 4.0,
                "estimated_cost_inr": 80,
                "transfer_wait_mins": 0,
                "notes": "First-mile station transfer (estimated)",
            },
            {
                "sequence_order": 2,
                "mode_code": "train",
                "from_label": f"{origin.name} Railway Junction",
                "to_label": f"{dest.name} Central Station",
                "from_lat": round(origin.latitude + 0.012, 4),
                "from_lng": round(origin.longitude + 0.012, 4),
                "to_lat": round(dest.latitude - 0.012, 4),
                "to_lng": round(dest.longitude - 0.012, 4),
                "duration_mins": main_dur,
                "distance_km": road_km,
                "estimated_cost_inr": main_cost,
                "transfer_wait_mins": 15,
                "notes": "Intercity rail leg (schematic estimate)",
            },
            {
                "sequence_order": 3,
                "mode_code": last_mile_mode,
                "from_label": f"{dest.name} Central Station",
                "to_label": f"{dest.name} Destination Zone",
                "from_lat": round(dest.latitude - 0.012, 4),
                "from_lng": round(dest.longitude - 0.012, 4),
                "to_lat": dest.latitude,
                "to_lng": dest.longitude,
                "duration_mins": last_mile_dur,
                "distance_km": 6.5,
                "estimated_cost_inr": last_mile_cost,
                "transfer_wait_mins": 15,
                "notes": f"Last-mile {'Metro' if dest.has_metro else 'Taxi'} transfer",
            },
        ]
        val = validate_route_feasibility(segs)
        combos.append(
            {
                "id": f"schematic-train-{origin.slug}-{dest.slug}",
                "title": f"Train + {'Metro' if dest.has_metro else 'Taxi'} Multimodal",
                "origin_slug": origin.slug,
                "destination_slug": dest.slug,
                "is_multimodal": True,
                "distance_km": round(road_km + 10.5, 1),
                "total_duration_mins": 15 + 15 + main_dur + 15 + last_mile_dur,
                "estimated_total_cost_inr": 80 + main_cost + last_mile_cost,
                "transfers_count": 2,
                "is_schematic_demo": True,
                "feasibility_verified": val["feasible"],
                "feasibility_warnings": val["warnings"],
                "data_status": "ESTIMATED",
                "segments": segs,
            }
        )

    # Combination 2: Bus + Auto-rickshaw
    if origin.has_bus_hub and dest.has_bus_hub:
        bus_dur = max(70, int(road_km / 48 * 60))
        bus_cost = max(200, int(road_km * 1.35))
        segs = [
            {
                "sequence_order": 1,
                "mode_code": "walking",
                "from_label": f"{origin.name} Pickup Point",
                "to_label": f"{origin.name} Bus Terminus",
                "from_lat": origin.latitude,
                "from_lng": origin.longitude,
                "to_lat": round(origin.latitude + 0.004, 4),
                "to_lng": round(origin.longitude - 0.004, 4),
                "duration_mins": 8,
                "distance_km": 0.6,
                "estimated_cost_inr": 0,
                "transfer_wait_mins": 0,
                "notes": "Short walk to boarding point",
            },
            {
                "sequence_order": 2,
                "mode_code": "bus",
                "from_label": f"{origin.name} Bus Terminus",
                "to_label": f"{dest.name} Bus Terminus",
                "from_lat": round(origin.latitude + 0.004, 4),
                "from_lng": round(origin.longitude - 0.004, 4),
                "to_lat": round(dest.latitude - 0.008, 4),
                "to_lng": round(dest.longitude + 0.008, 4),
                "duration_mins": bus_dur,
                "distance_km": road_km,
                "estimated_cost_inr": bus_cost,
                "transfer_wait_mins": 10,
                "notes": "Express highway coach (schematic estimate)",
            },
            {
                "sequence_order": 3,
                "mode_code": "auto",
                "from_label": f"{dest.name} Bus Terminus",
                "to_label": f"{dest.name} Destination Zone",
                "from_lat": round(dest.latitude - 0.008, 4),
                "from_lng": round(dest.longitude + 0.008, 4),
                "to_lat": dest.latitude,
                "to_lng": dest.longitude,
                "duration_mins": 14,
                "distance_km": 4.2,
                "estimated_cost_inr": 90,
                "transfer_wait_mins": 10,
                "notes": "Last-mile auto-rickshaw connection",
            },
        ]
        val = validate_route_feasibility(segs)
        combos.append(
            {
                "id": f"schematic-bus-{origin.slug}-{dest.slug}",
                "title": "Walking + Bus + Auto-rickshaw",
                "origin_slug": origin.slug,
                "destination_slug": dest.slug,
                "is_multimodal": True,
                "distance_km": round(road_km + 4.8, 1),
                "total_duration_mins": 8 + 10 + bus_dur + 10 + 14,
                "estimated_total_cost_inr": bus_cost + 90,
                "transfers_count": 2,
                "is_schematic_demo": True,
                "feasibility_verified": val["feasible"],
                "feasibility_warnings": val["warnings"],
                "data_status": "ESTIMATED",
                "segments": segs,
            }
        )

    # Combination 3: Direct Car / Taxi
    car_dur = max(45, int(road_km / 62 * 60))
    car_cost = max(750, int(road_km * 10.0))
    car_segs = [
        {
            "sequence_order": 1,
            "mode_code": "taxi",
            "from_label": f"{origin.name} Doorstep",
            "to_label": f"{dest.name} Destination",
            "from_lat": origin.latitude,
            "from_lng": origin.longitude,
            "to_lat": dest.latitude,
            "to_lng": dest.longitude,
            "duration_mins": car_dur,
            "distance_km": road_km,
            "estimated_cost_inr": car_cost,
            "transfer_wait_mins": 0,
            "notes": f"Direct highway corridor via waypoint ({mid_lat}, {mid_lng})",
        }
    ]
    combos.append(
        {
            "id": f"schematic-car-{origin.slug}-{dest.slug}",
            "title": "Direct Door-to-Door Taxi / Car",
            "origin_slug": origin.slug,
            "destination_slug": dest.slug,
            "is_multimodal": False,
            "distance_km": road_km,
            "total_duration_mins": car_dur,
            "estimated_total_cost_inr": car_cost,
            "transfers_count": 0,
            "is_schematic_demo": True,
            "feasibility_verified": True,
            "feasibility_warnings": [],
            "data_status": "ESTIMATED",
            "segments": car_segs,
        }
    )

    if preferred_combo:
        filtered = [c for c in combos if preferred_combo.lower() in c["title"].lower()]
        if filtered:
            return filtered
    return combos
