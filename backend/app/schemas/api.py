from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field
from app.recommendation.engine import RecommendationWeights


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)
    home_city: Optional[str] = "Chennai"
    preferred_language: str = "en"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class FirebaseLoginRequest(BaseModel):
    id_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


class JourneySearchRequest(BaseModel):
    origin_slug: str
    destination_slug: str
    departure_date: str
    return_date: Optional[str] = None
    passengers_adults: int = Field(default=1, ge=1, le=20)
    passengers_children: int = Field(default=0, ge=0, le=20)
    budget_inr: Optional[int] = Field(default=None, ge=0)
    preferred_modes: Optional[List[str]] = None
    preference_profile: str = "balanced"  # cheapest | fastest | balanced | comfort
    weights: Optional[RecommendationWeights] = None
    sort_by: Optional[str] = "recommended"  # recommended | price_asc | duration_asc | transfers_asc
    max_price_inr: Optional[int] = None
    max_duration_mins: Optional[int] = None
    max_transfers: Optional[int] = None


class RoutePlanRequest(BaseModel):
    origin_slug: str
    destination_slug: str
    preferred_combo: Optional[str] = None


class ItineraryGenerateRequest(BaseModel):
    origin_slug: str
    destination_slug: str
    days_count: int = Field(default=3, ge=1, le=10)
    budget_inr: int = Field(default=10000, ge=500)
    preferred_mode: str = "train"
    interests: Optional[List[str]] = None
    passengers: int = Field(default=1, ge=1, le=20)
    save: bool = False


class ItineraryUpdateRequest(BaseModel):
    title: Optional[str] = None
    days: Optional[List[Dict[str, Any]]] = None


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    language: str = "en"
    context_origin: Optional[str] = None
    context_destination: Optional[str] = None


class BookingRedirectRequest(BaseModel):
    provider_code: str
    journey_summary: str
    estimated_price_inr: int = Field(ge=0)
    target_url: Optional[str] = None


class TripCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    origin_slug: str
    destination_slug: str
    departure_date: str
    return_date: Optional[str] = None
    passengers: int = Field(default=1, ge=1, le=20)
    status: str = "upcoming"
    estimated_total_inr: int = Field(default=0, ge=0)
    selected_mode: str = "train"
    notes: str = ""


class TripUpdateRequest(BaseModel):
    title: Optional[str] = None
    departure_date: Optional[str] = None
    return_date: Optional[str] = None
    passengers: Optional[int] = None
    status: Optional[str] = None
    estimated_total_inr: Optional[int] = None
    notes: Optional[str] = None


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    phone_optional: Optional[str] = None
    home_city: Optional[str] = None
    preferred_language: Optional[str] = None
    onboarding_completed: Optional[bool] = None
    favourite_modes: Optional[List[str]] = None
    saved_locations: Optional[List[str]] = None
    travel_style: Optional[str] = None
    notify_price_alerts: Optional[bool] = None
    notify_disruptions: Optional[bool] = None
    notify_trip_reminders: Optional[bool] = None
