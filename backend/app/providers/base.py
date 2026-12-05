from abc import ABC, abstractmethod
from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DataStatus(str, Enum):
    LIVE_VERIFIED = "LIVE_VERIFIED"
    ESTIMATED = "ESTIMATED"
    DEMONSTRATION = "DEMONSTRATION"
    STALE = "STALE"
    UNAVAILABLE = "UNAVAILABLE"


class NormalizedJourneyOption(BaseModel):
    id: str
    mode_code: str
    mode_label: str
    provider_code: str
    provider_name: str
    service_name: str
    origin_slug: str
    origin_name: str
    destination_slug: str
    destination_name: str
    departure_time: str
    arrival_time: str
    duration_mins: int
    total_journey_duration_mins: int
    distance_km: float
    price_min_inr: int
    price_max_inr: int
    additional_fees_inr: int = 0
    transfers_count: int = 0
    availability_status: str
    highlight_tag: str = "Standard"
    convenience_score: float = 0.75
    booking_provider: str
    booking_url: str
    data_status: DataStatus = DataStatus.DEMONSTRATION
    source_name: str
    last_updated: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    is_available: bool = True
    notes: str = ""


class ProviderHealthReport(BaseModel):
    provider_code: str
    provider_name: str
    category: str
    status: DataStatus
    configured: bool
    message: str
    last_checked: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )


class TravelProviderAdapter(ABC):
    """Provider-independent contract for transport, accommodation, weather, and routing."""

    provider_code: str
    provider_name: str
    category: str

    @abstractmethod
    def is_configured(self) -> bool:
        ...

    @abstractmethod
    def search(
        self, origin_slug: str, destination_slug: str, travel_date: str, **kwargs: Any
    ) -> List[NormalizedJourneyOption]:
        ...

    @abstractmethod
    def check_health(self) -> ProviderHealthReport:
        ...

    def get_booking_link(
        self, origin_slug: str, destination_slug: str, travel_date: str
    ) -> Dict[str, Any]:
        return {
            "provider_code": self.provider_code,
            "provider_name": self.provider_name,
            "configured": self.is_configured(),
            "notice": (
                "Booking is completed externally on the authorized provider website. "
                "BON VOYAGE does not issue tickets directly."
            ),
        }
