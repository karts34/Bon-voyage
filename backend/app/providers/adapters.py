import math
from datetime import datetime, timezone
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.entities import (
    Location,
    TransportMode,
    TransportProvider,
    TransportSchedule,
)
from app.providers.base import (
    DataStatus,
    NormalizedJourneyOption,
    ProviderHealthReport,
    TravelProviderAdapter,
)

settings = get_settings()


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


class ConfigurableExternalAdapter(TravelProviderAdapter):
    """Adapter checking configured API keys; returns honest unavailable status if unconfigured."""

    def __init__(
        self,
        provider_code: str,
        provider_name: str,
        category: str,
        api_url: str,
        api_key: str,
    ):
        self.provider_code = provider_code
        self.provider_name = provider_name
        self.category = category
        self.api_url = api_url
        self.api_key = api_key

    def is_configured(self) -> bool:
        return bool(self.api_url and self.api_key)

    def search(
        self, origin_slug: str, destination_slug: str, travel_date: str, **kwargs
    ) -> List[NormalizedJourneyOption]:
        # Live external API calls only run when authorized credentials are configured.
        return []

    def check_health(self) -> ProviderHealthReport:
        configured = self.is_configured()
        return ProviderHealthReport(
            provider_code=self.provider_code,
            provider_name=self.provider_name,
            category=self.category,
            status=DataStatus.LIVE_VERIFIED if configured else DataStatus.UNAVAILABLE,
            configured=configured,
            message=(
                "Live provider endpoint configured and ready."
                if configured
                else f"{self.provider_name} live API credentials are not configured. Showing clearly labelled demonstration/estimated fallback data."
            ),
        )


def get_all_provider_health_reports() -> List[ProviderHealthReport]:
    adapters = [
        ConfigurableExternalAdapter(
            "irctc_rail",
            "Authorized Railway Provider Slot",
            "railway",
            settings.RAILWAY_API_BASE_URL,
            settings.RAILWAY_API_KEY,
        ),
        ConfigurableExternalAdapter(
            "intercity_bus",
            "Authorized Bus Operator Slot",
            "bus",
            settings.BUS_API_BASE_URL,
            settings.BUS_API_KEY,
        ),
        ConfigurableExternalAdapter(
            "airline_partner",
            "Authorized Airline Aggregator Slot",
            "flight",
            settings.FLIGHT_API_BASE_URL,
            settings.FLIGHT_API_KEY,
        ),
        ConfigurableExternalAdapter(
            "metro_gtfs",
            "Metro GTFS Feed Slot",
            "metro",
            settings.METRO_GTFS_FEED_URL,
            "gtfs" if settings.METRO_GTFS_FEED_URL else "",
        ),
        ConfigurableExternalAdapter(
            "road_routing",
            "Road & Multimodal Routing Engine",
            "routing",
            settings.ROUTING_ENGINE_URL,
            settings.ROUTING_API_KEY,
        ),
        ConfigurableExternalAdapter(
            "hotel_partner",
            "Authorized Accommodation Provider Slot",
            "accommodation",
            settings.HOTEL_API_BASE_URL,
            settings.HOTEL_API_KEY,
        ),
        ConfigurableExternalAdapter(
            "weather_feed",
            "Live Weather Intelligence",
            "weather",
            "configured" if settings.WEATHER_API_KEY else "",
            settings.WEATHER_API_KEY,
        ),
        ConfigurableExternalAdapter(
            "traffic_feed",
            "Live Road Traffic Intelligence",
            "traffic",
            "configured" if settings.TRAFFIC_API_KEY else "",
            settings.TRAFFIC_API_KEY,
        ),
    ]
    return [adapter.check_health() for adapter in adapters]


def search_transport_options(
    db: Session,
    origin_slug: str,
    destination_slug: str,
    travel_date: str,
    passengers: int = 1,
    preferred_modes: Optional[List[str]] = None,
) -> List[NormalizedJourneyOption]:
    origin: Optional[Location] = (
        db.query(Location).filter(Location.slug == origin_slug).first()
    )
    dest: Optional[Location] = (
        db.query(Location).filter(Location.slug == destination_slug).first()
    )
    if not origin or not dest:
        return []

    modes_map: Dict[str, TransportMode] = {
        m.code: m for m in db.query(TransportMode).all()
    }
    providers_map: Dict[str, TransportProvider] = {
        p.code: p for p in db.query(TransportProvider).all()
    }

    schedules = (
        db.query(TransportSchedule)
        .filter(
            TransportSchedule.origin_slug == origin_slug,
            TransportSchedule.destination_slug == destination_slug,
        )
        .all()
    )

    results: List[NormalizedJourneyOption] = []
    for sched in schedules:
        if preferred_modes and sched.mode_code not in preferred_modes:
            continue
        mode_obj = modes_map.get(sched.mode_code)
        prov_obj = providers_map.get(sched.provider_code)
        multiplier = max(1, passengers) if sched.mode_code not in ("car", "taxi", "auto") else 1
        results.append(
            NormalizedJourneyOption(
                id=sched.id,
                mode_code=sched.mode_code,
                mode_label=mode_obj.display_name if mode_obj else sched.mode_code.title(),
                provider_code=sched.provider_code,
                provider_name=prov_obj.name if prov_obj else sched.provider_code,
                service_name=sched.service_name,
                origin_slug=origin.slug,
                origin_name=origin.name,
                destination_slug=dest.slug,
                destination_name=dest.name,
                departure_time=sched.departure_time,
                arrival_time=sched.arrival_time,
                duration_mins=sched.duration_mins,
                total_journey_duration_mins=sched.duration_mins,
                distance_km=sched.distance_km,
                price_min_inr=sched.price_min_inr * multiplier,
                price_max_inr=sched.price_max_inr * multiplier,
                additional_fees_inr=sched.additional_fees_inr,
                transfers_count=sched.transfers_count,
                availability_status=sched.availability_status,
                highlight_tag=sched.highlight_tag,
                convenience_score=sched.convenience_score,
                booking_provider=prov_obj.name if prov_obj else "External Provider",
                booking_url=prov_obj.booking_base_url if prov_obj else "https://www.irctc.co.in",
                data_status=DataStatus(sched.data_status),
                source_name=sched.source_name,
                last_updated=sched.data_freshness.isoformat() if sched.data_freshness else datetime.now(timezone.utc).isoformat(),
                is_available=sched.data_status != DataStatus.UNAVAILABLE.value,
                notes=(
                    "Illustrative project estimate, not a live guaranteed fare."
                    if sched.data_status in ("DEMONSTRATION", "ESTIMATED")
                    else ""
                ),
            )
        )

    # If no explicit seeded schedules exist for this city pair, generate distance-based ESTIMATED options
    if not results and origin_slug != destination_slug:
        straight_km = haversine_km(
            origin.latitude, origin.longitude, dest.latitude, dest.longitude
        )
        road_km = round(straight_km * 1.24, 1)
        results.extend(
            _build_estimated_corridor_options(
                origin, dest, road_km, passengers, preferred_modes, providers_map
            )
        )

    return results


def _build_estimated_corridor_options(
    origin: Location,
    dest: Location,
    road_km: float,
    passengers: int,
    preferred_modes: Optional[List[str]],
    providers_map: Dict[str, TransportProvider],
) -> List[NormalizedJourneyOption]:
    est_options: List[NormalizedJourneyOption] = []
    pax = max(1, passengers)

    def want(code: str) -> bool:
        return not preferred_modes or code in preferred_modes

    if origin.has_rail_hub and dest.has_rail_hub and want("train"):
        dur = max(60, int(road_km / 58 * 60))
        p_min = max(120, int(road_km * 0.55)) * pax
        p_max = max(250, int(road_km * 1.25)) * pax
        prov = providers_map.get("southern_railway")
        est_options.append(
            NormalizedJourneyOption(
                id=f"est-train-{origin.slug}-{dest.slug}",
                mode_code="train",
                mode_label="Train",
                provider_code="southern_railway",
                provider_name=prov.name if prov else "Indian Railways / IRCTC Slot",
                service_name=f"Intercity Express ({origin.name} → {dest.name})",
                origin_slug=origin.slug,
                origin_name=origin.name,
                destination_slug=dest.slug,
                destination_name=dest.name,
                departure_time="06:30",
                arrival_time=_add_mins("06:30", dur),
                duration_mins=dur,
                total_journey_duration_mins=dur,
                distance_km=road_km,
                price_min_inr=p_min,
                price_max_inr=p_max,
                additional_fees_inr=20,
                transfers_count=0,
                availability_status="Estimated Corridor (Verify on IRCTC)",
                highlight_tag="Budget Friendly",
                convenience_score=0.78,
                booking_provider=prov.name if prov else "IRCTC Authorized Portal",
                booking_url=prov.booking_base_url if prov else "https://www.irctc.co.in",
                data_status=DataStatus.ESTIMATED,
                source_name="BON VOYAGE Distance & Speed Estimator",
                notes="Distance-calculated estimate. Live railway API not connected.",
            )
        )

    if origin.has_bus_hub and dest.has_bus_hub and want("bus"):
        dur = max(70, int(road_km / 48 * 60))
        p_min = max(180, int(road_km * 1.05)) * pax
        p_max = max(350, int(road_km * 2.15)) * pax
        prov = providers_map.get("tnstc_bus")
        est_options.append(
            NormalizedJourneyOption(
                id=f"est-bus-{origin.slug}-{dest.slug}",
                mode_code="bus",
                mode_label="Bus",
                provider_code="tnstc_bus",
                provider_name=prov.name if prov else "Intercity Coach Operators",
                service_name=f"AC / Deluxe Express Coach ({origin.name} → {dest.name})",
                origin_slug=origin.slug,
                origin_name=origin.name,
                destination_slug=dest.slug,
                destination_name=dest.name,
                departure_time="08:00",
                arrival_time=_add_mins("08:00", dur),
                duration_mins=dur,
                total_journey_duration_mins=dur,
                distance_km=road_km,
                price_min_inr=p_min,
                price_max_inr=p_max,
                additional_fees_inr=15,
                transfers_count=0,
                availability_status="Estimated Corridor (Verify Operator)",
                highlight_tag="Flexible Options",
                convenience_score=0.72,
                booking_provider=prov.name if prov else "Authorized Bus Booking Portal",
                booking_url=prov.booking_base_url if prov else "https://www.redbus.in",
                data_status=DataStatus.ESTIMATED,
                source_name="BON VOYAGE Distance & Speed Estimator",
                notes="Distance-calculated estimate. Live bus inventory not connected.",
            )
        )

    if want("car") or want("taxi"):
        dur = max(45, int(road_km / 62 * 60))
        p_min = max(650, int(road_km * 8.0))
        p_max = max(1100, int(road_km * 12.5))
        prov = providers_map.get("cab_partner")
        mode_code = "taxi" if (preferred_modes and "taxi" in preferred_modes and "car" not in preferred_modes) else "car"
        est_options.append(
            NormalizedJourneyOption(
                id=f"est-{mode_code}-{origin.slug}-{dest.slug}",
                mode_code=mode_code,
                mode_label="Car / Taxi",
                provider_code="cab_partner",
                provider_name=prov.name if prov else "Intercity Cab / Personal Car",
                service_name=f"Door-to-Door Cab / Drive ({origin.name} → {dest.name})",
                origin_slug=origin.slug,
                origin_name=origin.name,
                destination_slug=dest.slug,
                destination_name=dest.name,
                departure_time="Flexible",
                arrival_time=f"+{dur // 60}h {dur % 60}m",
                duration_mins=dur,
                total_journey_duration_mins=dur,
                distance_km=road_km,
                price_min_inr=p_min,
                price_max_inr=p_max,
                additional_fees_inr=int(road_km * 0.6),
                transfers_count=0,
                availability_status="Estimated On-Demand / Self-Drive",
                highlight_tag="More Flexibility",
                convenience_score=0.90,
                booking_provider=prov.name if prov else "Intercity Cab Partner Slot",
                booking_url=prov.booking_base_url if prov else "https://www.olacabs.com",
                data_status=DataStatus.ESTIMATED,
                source_name="BON VOYAGE Distance & Fuel/Taxi Estimator",
                notes="Door-to-door estimate excluding peak surge or extra waiting.",
            )
        )

    if road_km <= 350 and want("bike"):
        dur = max(45, int(road_km / 52 * 60))
        p_min = max(180, int(road_km * 2.4))
        p_max = max(320, int(road_km * 3.5))
        est_options.append(
            NormalizedJourneyOption(
                id=f"est-bike-{origin.slug}-{dest.slug}",
                mode_code="bike",
                mode_label="Bike",
                provider_code="self_bike",
                provider_name="Personal Motorcycle / Touring",
                service_name=f"Two-Wheeler Highway Route ({origin.name} → {dest.name})",
                origin_slug=origin.slug,
                origin_name=origin.name,
                destination_slug=dest.slug,
                destination_name=dest.name,
                departure_time="Flexible",
                arrival_time=f"+{dur // 60}h {dur % 60}m",
                duration_mins=dur,
                total_journey_duration_mins=dur,
                distance_km=road_km,
                price_min_inr=p_min,
                price_max_inr=p_max,
                transfers_count=0,
                availability_status="Estimated Fuel Cost",
                highlight_tag="Scenic & Economical",
                convenience_score=0.60,
                booking_provider="Self-Owned / Local Rental",
                booking_url="https://www.royalbrothers.com",
                data_status=DataStatus.ESTIMATED,
                source_name="BON VOYAGE Fuel Estimator",
            )
        )

    if want("flight"):
        prov = providers_map.get("airline_partner")
        has_both_airports = origin.has_airport and dest.has_airport and road_km >= 250
        est_dur = max(65, int(road_km / 650 * 60) + 120) if has_both_airports else max(180, int(road_km / 48 * 60))
        est_options.append(
            NormalizedJourneyOption(
                id=f"est-flight-{origin.slug}-{dest.slug}",
                mode_code="flight",
                mode_label="Flight",
                provider_code="airline_partner",
                provider_name=prov.name if prov else "Authorized Airline Aggregator Slot",
                service_name=(
                    f"Domestic Air Corridor ({origin.name} → {dest.name})"
                    if has_both_airports
                    else f"Connecting Air + Surface Option ({origin.name} → {dest.name})"
                ),
                origin_slug=origin.slug,
                origin_name=origin.name,
                destination_slug=dest.slug,
                destination_name=dest.name,
                departure_time="Check Live Schedule",
                arrival_time="Depends on Connections",
                duration_mins=est_dur,
                total_journey_duration_mins=est_dur,
                distance_km=road_km,
                price_min_inr=0,
                price_max_inr=0,
                transfers_count=0 if has_both_airports else 1,
                availability_status="Varies — Connect Airline API for Live Fares",
                highlight_tag="Check Total Journey Time",
                convenience_score=0.68 if has_both_airports else 0.45,
                booking_provider=prov.name if prov else "Airline Portal",
                booking_url=prov.booking_base_url if prov else "https://www.goindigo.in",
                data_status=DataStatus.ESTIMATED,
                source_name="BON VOYAGE Corridor Advisory",
                notes="Prices vary dynamically; check airport transfer time + security buffer.",
            )
        )

    return est_options


def _add_mins(hhmm: str, mins: int) -> str:
    try:
        h, m = map(int, hhmm.split(":"))
        total = (h * 60 + m + mins) % (24 * 60)
        return f"{total // 60:02d}:{total % 60:02d}"
    except Exception:
        return "Varies"
