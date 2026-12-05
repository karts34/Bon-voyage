import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class UserRole(Base):
    __tablename__ = "user_roles"

    id = Column(String(36), primary_key=True, default=new_uuid)
    name = Column(String(40), unique=True, nullable=False, index=True)  # traveler | admin | moderator
    description = Column(String(255), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=new_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    firebase_uid = Column(String(128), unique=True, nullable=True, index=True)
    role_name = Column(String(40), ForeignKey("user_roles.name"), default="traveler", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    preferences = relationship("UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan")


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    full_name = Column(String(120), default="Traveler", nullable=False)
    phone_optional = Column(String(32), nullable=True)
    home_city = Column(String(100), default="Chennai")
    avatar_url = Column(String(500), nullable=True)
    preferred_language = Column(String(10), default="en", nullable=False)
    currency_code = Column(String(10), default="INR", nullable=False)
    timezone_name = Column(String(64), default="Asia/Kolkata", nullable=False)
    onboarding_completed = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="profile")


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    favourite_modes = Column(JSON, default=list)
    saved_locations = Column(JSON, default=list)
    travel_style = Column(String(40), default="balanced")  # budget | fast | comfort | balanced
    cost_weight = Column(Float, default=0.40)
    duration_weight = Column(Float, default=0.30)
    convenience_weight = Column(Float, default=0.20)
    transfers_weight = Column(Float, default=0.10)
    accessibility_needs = Column(JSON, default=list)
    notify_price_alerts = Column(Boolean, default=True)
    notify_disruptions = Column(Boolean, default=True)
    notify_trip_reminders = Column(Boolean, default=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="preferences")


class TransportMode(Base):
    __tablename__ = "transport_modes"

    id = Column(String(36), primary_key=True, default=new_uuid)
    code = Column(String(32), unique=True, nullable=False, index=True)  # train, bus, flight, metro, taxi, auto, car, bike, ferry, walking
    display_name = Column(String(64), nullable=False)
    category = Column(String(40), default="intercity")
    avg_speed_kmh = Column(Float, default=50.0)
    base_rate_per_km = Column(Float, default=2.0)
    image_path = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)


class TransportProvider(Base):
    __tablename__ = "transport_providers"

    id = Column(String(36), primary_key=True, default=new_uuid)
    code = Column(String(64), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    mode_code = Column(String(32), ForeignKey("transport_modes.code"), nullable=False)
    booking_base_url = Column(String(500), nullable=False)
    integration_status = Column(String(40), default="demonstration_seeded", nullable=False)  # connected | demonstration_seeded | unavailable
    is_authorized = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, default="")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class ProviderIntegration(Base):
    __tablename__ = "provider_integrations"

    id = Column(String(36), primary_key=True, default=new_uuid)
    provider_id = Column(String(36), ForeignKey("transport_providers.id", ondelete="CASCADE"), nullable=False)
    category = Column(String(40), nullable=False)  # railway, bus, flight, metro, road, taxi, accommodation, tourist, weather, traffic
    endpoint_configured = Column(Boolean, default=False, nullable=False)
    auth_type = Column(String(40), default="api_key")
    timeout_ms = Column(Integer, default=5000)
    rate_limit_rpm = Column(Integer, default=60)
    last_checked_at = Column(DateTime(timezone=True), default=utcnow)
    data_status = Column(String(32), default="UNAVAILABLE", nullable=False)


class ProviderHealth(Base):
    __tablename__ = "provider_health"

    id = Column(String(36), primary_key=True, default=new_uuid)
    provider_code = Column(String(64), nullable=False, index=True)
    status = Column(String(32), default="UNAVAILABLE", nullable=False)  # LIVE_VERIFIED | DEMONSTRATION | STALE | UNAVAILABLE
    latency_ms = Column(Float, default=0.0)
    error_count_24h = Column(Integer, default=0)
    last_message = Column(String(255), default="No live credentials configured; demonstration/estimated fallback active.")
    checked_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Location(Base):
    __tablename__ = "locations"

    id = Column(String(36), primary_key=True, default=new_uuid)
    slug = Column(String(80), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False, index=True)
    state = Column(String(100), nullable=False)
    country = Column(String(80), default="India", nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    timezone_name = Column(String(64), default="Asia/Kolkata", nullable=False)
    has_rail_hub = Column(Boolean, default=True)
    has_bus_hub = Column(Boolean, default=True)
    has_airport = Column(Boolean, default=False)
    has_metro = Column(Boolean, default=False)
    has_ferry = Column(Boolean, default=False)
    popularity_score = Column(Integer, default=50)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class TouristDestination(Base):
    __tablename__ = "tourist_destinations"

    id = Column(String(36), primary_key=True, default=new_uuid)
    location_id = Column(String(36), ForeignKey("locations.id", ondelete="CASCADE"), unique=True, nullable=False)
    slug = Column(String(80), unique=True, nullable=False, index=True)
    title = Column(String(120), nullable=False)
    tagline = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(60), default="City & Culture")  # Hill Station | Heritage | Beach | Tech Hub | Backwaters
    best_season = Column(String(100), default="October – March")
    avg_daily_budget_inr = Column(Integer, default=2200)
    image_path = Column(String(255), nullable=False)
    local_foods = Column(JSON, default=list)
    travel_tips = Column(JSON, default=list)
    data_status = Column(String(32), default="DEMONSTRATION", nullable=False)
    source_name = Column(String(120), default="BON VOYAGE Curated Demonstration Guide")
    data_freshness = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    location = relationship("Location")
    attractions = relationship("TouristAttraction", back_populates="destination", cascade="all, delete-orphan")


class TouristAttraction(Base):
    __tablename__ = "tourist_attractions"

    id = Column(String(36), primary_key=True, default=new_uuid)
    destination_id = Column(String(36), ForeignKey("tourist_destinations.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    category = Column(String(60), default="Landmark")  # Historical | Nature | Activity | Food | Cultural
    description = Column(Text, nullable=False)
    entry_fee_inr = Column(Integer, nullable=True)  # None = verify on site
    entry_fee_note = Column(String(160), default="Illustrative estimate; verify official ticket counter")
    opening_hours_note = Column(String(160), default="Timings vary seasonally; verify locally")
    suggested_duration_mins = Column(Integer, default=90)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    distance_from_center_km = Column(Float, default=3.5)
    accessibility_note = Column(String(200), default="Verify step-free access on site")
    nearby_transport = Column(String(200), default="Local bus, auto-rickshaw, taxi")
    image_path = Column(String(255), nullable=True)
    data_status = Column(String(32), default="ESTIMATED", nullable=False)
    source_name = Column(String(120), default="BON VOYAGE Curated Guide")

    destination = relationship("TouristDestination", back_populates="attractions")


class AccommodationRecord(Base):
    __tablename__ = "accommodation_records"

    id = Column(String(36), primary_key=True, default=new_uuid)
    location_slug = Column(String(80), ForeignKey("locations.slug"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    accommodation_type = Column(String(50), default="Hotel")  # Hotel | Boutique | Hostel | Resort | Homestay
    tier = Column(String(32), default="mid_range")  # budget | mid_range | luxury
    estimated_price_per_night_inr = Column(Integer, nullable=False)
    currency_code = Column(String(10), default="INR", nullable=False)
    distance_to_center_km = Column(Float, default=2.0)
    amenities = Column(JSON, default=list)
    provider_name = Column(String(100), default="Partner Accommodation Slot")
    booking_redirect_url = Column(String(500), nullable=False)
    image_path = Column(String(255), nullable=False)
    rating_note = Column(String(160), default="Authorized ratings require partner API connection")
    data_status = Column(String(32), default="DEMONSTRATION", nullable=False)
    data_freshness = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Route(Base):
    __tablename__ = "routes"

    id = Column(String(36), primary_key=True, default=new_uuid)
    origin_slug = Column(String(80), ForeignKey("locations.slug"), nullable=False, index=True)
    destination_slug = Column(String(80), ForeignKey("locations.slug"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    is_multimodal = Column(Boolean, default=False, nullable=False)
    distance_km = Column(Float, nullable=False)
    total_duration_mins = Column(Integer, nullable=False)
    estimated_total_cost_inr = Column(Integer, nullable=False)
    transfers_count = Column(Integer, default=0, nullable=False)
    is_schematic_demo = Column(Boolean, default=True, nullable=False)
    feasibility_verified = Column(Boolean, default=True, nullable=False)
    data_status = Column(String(32), default="DEMONSTRATION", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    segments = relationship("RouteSegment", back_populates="route", cascade="all, delete-orphan", order_by="RouteSegment.sequence_order")


class RouteSegment(Base):
    __tablename__ = "route_segments"

    id = Column(String(36), primary_key=True, default=new_uuid)
    route_id = Column(String(36), ForeignKey("routes.id", ondelete="CASCADE"), nullable=False, index=True)
    sequence_order = Column(Integer, nullable=False)
    mode_code = Column(String(32), nullable=False)
    from_label = Column(String(120), nullable=False)
    to_label = Column(String(120), nullable=False)
    from_lat = Column(Float, nullable=False)
    from_lng = Column(Float, nullable=False)
    to_lat = Column(Float, nullable=False)
    to_lng = Column(Float, nullable=False)
    duration_mins = Column(Integer, nullable=False)
    distance_km = Column(Float, nullable=False)
    estimated_cost_inr = Column(Integer, nullable=False)
    transfer_wait_mins = Column(Integer, default=0, nullable=False)
    notes = Column(String(255), default="")

    route = relationship("Route", back_populates="segments")


class TransportSchedule(Base):
    __tablename__ = "transport_schedules"

    id = Column(String(36), primary_key=True, default=new_uuid)
    origin_slug = Column(String(80), ForeignKey("locations.slug"), nullable=False, index=True)
    destination_slug = Column(String(80), ForeignKey("locations.slug"), nullable=False, index=True)
    mode_code = Column(String(32), ForeignKey("transport_modes.code"), nullable=False, index=True)
    provider_code = Column(String(64), ForeignKey("transport_providers.code"), nullable=False)
    service_name = Column(String(150), nullable=False)
    departure_time = Column(String(20), nullable=False)  # HH:MM local
    arrival_time = Column(String(20), nullable=False)
    duration_mins = Column(Integer, nullable=False)
    distance_km = Column(Float, nullable=False)
    price_min_inr = Column(Integer, nullable=False)
    price_max_inr = Column(Integer, nullable=False)
    additional_fees_inr = Column(Integer, default=0)
    transfers_count = Column(Integer, default=0)
    availability_status = Column(String(80), default="Illustrative Estimate (Verify Live)")
    highlight_tag = Column(String(60), default="Standard Option")
    convenience_score = Column(Float, default=0.75)  # 0..1
    data_status = Column(String(32), default="DEMONSTRATION", nullable=False)
    source_name = Column(String(120), default="BON VOYAGE Illustrative Catalog")
    timezone_name = Column(String(64), default="Asia/Kolkata", nullable=False)
    currency_code = Column(String(10), default="INR", nullable=False)
    data_freshness = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class JourneySearch(Base):
    __tablename__ = "journey_searches"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    origin_slug = Column(String(80), nullable=False)
    destination_slug = Column(String(80), nullable=False)
    departure_date = Column(String(20), nullable=False)
    return_date = Column(String(20), nullable=True)
    passengers_adults = Column(Integer, default=1)
    passengers_children = Column(Integer, default=0)
    budget_inr = Column(Integer, nullable=True)
    preferred_modes = Column(JSON, default=list)
    preference_profile = Column(String(40), default="balanced")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    results = relationship("JourneyResult", back_populates="search", cascade="all, delete-orphan")


class JourneyResult(Base):
    __tablename__ = "journey_results"

    id = Column(String(36), primary_key=True, default=new_uuid)
    search_id = Column(String(36), ForeignKey("journey_searches.id", ondelete="CASCADE"), nullable=False, index=True)
    mode_code = Column(String(32), nullable=False)
    provider_name = Column(String(120), nullable=False)
    service_name = Column(String(150), nullable=False)
    price_min_inr = Column(Integer, nullable=False)
    price_max_inr = Column(Integer, nullable=False)
    duration_mins = Column(Integer, nullable=False)
    transfers_count = Column(Integer, default=0)
    score = Column(Float, default=0.0)
    recommendation_category = Column(String(50), nullable=True)
    data_status = Column(String(32), default="DEMONSTRATION", nullable=False)

    search = relationship("JourneySearch", back_populates="results")


class SavedTrip(Base):
    __tablename__ = "saved_trips"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    origin_slug = Column(String(80), nullable=False)
    destination_slug = Column(String(80), nullable=False)
    departure_date = Column(String(20), nullable=False)
    return_date = Column(String(20), nullable=True)
    passengers = Column(Integer, default=1)
    status = Column(String(32), default="upcoming", nullable=False)  # upcoming | completed | cancelled | saved
    estimated_total_inr = Column(Integer, default=0)
    selected_mode = Column(String(40), default="train")
    notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    segments = relationship("TripSegment", back_populates="trip", cascade="all, delete-orphan")


class TripSegment(Base):
    __tablename__ = "trip_segments"

    id = Column(String(36), primary_key=True, default=new_uuid)
    trip_id = Column(String(36), ForeignKey("saved_trips.id", ondelete="CASCADE"), nullable=False, index=True)
    sequence_order = Column(Integer, default=1)
    mode_code = Column(String(32), nullable=False)
    provider_name = Column(String(120), nullable=False)
    from_location = Column(String(120), nullable=False)
    to_location = Column(String(120), nullable=False)
    departure_time = Column(String(32), default="08:00")
    arrival_time = Column(String(32), default="13:30")
    estimated_cost_inr = Column(Integer, default=0)
    data_status = Column(String(32), default="ESTIMATED")

    trip = relationship("SavedTrip", back_populates="segments")


class Itinerary(Base):
    __tablename__ = "itineraries"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(160), nullable=False)
    origin_slug = Column(String(80), nullable=False)
    destination_slug = Column(String(80), nullable=False)
    days_count = Column(Integer, default=3, nullable=False)
    budget_inr = Column(Integer, default=10000, nullable=False)
    estimated_total_inr = Column(Integer, default=0, nullable=False)
    share_code = Column(String(32), unique=True, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    days = relationship("ItineraryDay", back_populates="itinerary", cascade="all, delete-orphan", order_by="ItineraryDay.day_number")


class ItineraryDay(Base):
    __tablename__ = "itinerary_days"

    id = Column(String(36), primary_key=True, default=new_uuid)
    itinerary_id = Column(String(36), ForeignKey("itineraries.id", ondelete="CASCADE"), nullable=False, index=True)
    day_number = Column(Integer, nullable=False)
    theme_title = Column(String(150), nullable=False)
    estimated_daily_cost_inr = Column(Integer, default=0)

    itinerary = relationship("Itinerary", back_populates="days")
    activities = relationship("ItineraryActivity", back_populates="day", cascade="all, delete-orphan", order_by="ItineraryActivity.sequence_order")


class ItineraryActivity(Base):
    __tablename__ = "itinerary_activities"

    id = Column(String(36), primary_key=True, default=new_uuid)
    day_id = Column(String(36), ForeignKey("itinerary_days.id", ondelete="CASCADE"), nullable=False, index=True)
    sequence_order = Column(Integer, nullable=False)
    slot = Column(String(32), default="Morning")  # Morning | Afternoon | Evening | Night
    activity_type = Column(String(40), default="attraction")  # transport | attraction | food | accommodation | rest
    title = Column(String(160), nullable=False)
    description = Column(Text, default="")
    duration_mins = Column(Integer, default=90)
    estimated_cost_inr = Column(Integer, default=0)
    location_label = Column(String(140), default="")

    day = relationship("ItineraryDay", back_populates="activities")


class BudgetPlan(Base):
    __tablename__ = "budget_plans"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(140), default="Trip Budget Plan")
    total_budget_inr = Column(Integer, nullable=False)
    passengers = Column(Integer, default=1, nullable=False)
    days = Column(Integer, default=3, nullable=False)
    estimated_total_inr = Column(Integer, default=0, nullable=False)
    currency_code = Column(String(10), default="INR", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    items = relationship("BudgetExpenseItem", back_populates="budget_plan", cascade="all, delete-orphan")


class BudgetExpenseItem(Base):
    __tablename__ = "budget_expense_items"

    id = Column(String(36), primary_key=True, default=new_uuid)
    budget_plan_id = Column(String(36), ForeignKey("budget_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(60), nullable=False)
    amount_inr = Column(Integer, nullable=False)
    value_source = Column(String(32), default="estimated")  # actual | user_entered | estimated
    notes = Column(String(200), default="")

    budget_plan = relationship("BudgetPlan", back_populates="items")


class BookingReference(Base):
    __tablename__ = "booking_references"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    provider_code = Column(String(64), nullable=False)
    provider_name = Column(String(120), nullable=False)
    journey_summary = Column(String(255), nullable=False)
    estimated_price_inr = Column(Integer, nullable=False)
    redirect_url = Column(String(500), nullable=False)
    status = Column(String(40), default="redirect_prepared")  # redirect_prepared (never claims ticket issued)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(40), default="info")  # info | reminder | alert
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(160), default="New Travel Consultation")
    language = Column(String(10), default="en")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    messages = relationship("AIConversationMessage", back_populates="conversation", cascade="all, delete-orphan", order_by="AIConversationMessage.created_at")


class AIConversationMessage(Base):
    __tablename__ = "ai_conversation_messages"

    id = Column(String(36), primary_key=True, default=new_uuid)
    conversation_id = Column(String(36), ForeignKey("ai_conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    structured_payload = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    conversation = relationship("AIConversation", back_populates="messages")


class FavouriteDestination(Base):
    __tablename__ = "favourite_destinations"
    __table_args__ = (UniqueConstraint("user_id", "destination_slug", name="uq_user_fav_dest"),)

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    destination_slug = Column(String(80), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class UserActivity(Base):
    __tablename__ = "user_activity"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(80), nullable=False)
    details = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AdminAuditLog(Base):
    __tablename__ = "admin_audit_logs"

    id = Column(String(36), primary_key=True, default=new_uuid)
    admin_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(100), nullable=False, index=True)
    target_type = Column(String(60), nullable=False)
    target_id = Column(String(80), nullable=True)
    metadata_json = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SystemLog(Base):
    __tablename__ = "system_logs"

    id = Column(String(36), primary_key=True, default=new_uuid)
    level = Column(String(20), default="INFO", nullable=False, index=True)
    component = Column(String(80), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


Index("ix_schedules_route_pair", TransportSchedule.origin_slug, TransportSchedule.destination_slug)
Index("ix_routes_pair", Route.origin_slug, Route.destination_slug)
