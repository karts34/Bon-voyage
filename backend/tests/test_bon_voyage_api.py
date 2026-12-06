import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

os.environ["DATABASE_URL"] = f"sqlite:///{BACKEND_DIR / 'test_bonvoyage.db'}"

from app.database.seed import seed_database  # noqa: E402
from app.database.session import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.routing.multimodal import validate_route_feasibility  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    test_db_file = BACKEND_DIR / "test_bonvoyage.db"
    if test_db_file.exists():
        test_db_file.unlink()


client = TestClient(app)


def _login(email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_health_check():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


@pytest.mark.parametrize(
    "origin",
    [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8085",
        "http://127.0.0.1:8085",
        "http://localhost:8086",
        "http://127.0.0.1:8086",
    ],
)
def test_travel_api_cors_preflight_allows_development_origins(origin):
    res = client.options(
        "/api/v1/journeys/compare",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )

    assert res.status_code == 200
    assert res.headers["access-control-allow-origin"] == origin
    assert "POST" in res.headers["access-control-allow-methods"]
    allowed_headers = res.headers["access-control-allow-headers"].lower()
    assert "authorization" in allowed_headers
    assert "content-type" in allowed_headers
    assert res.headers.get("access-control-allow-credentials") != "true"


def test_cors_headers_are_present_on_validation_errors():
    origin = "http://localhost:8086"
    res = client.post(
        "/api/v1/journeys/compare",
        headers={"Origin": origin},
        json={
            "origin_slug": "salem",
            "destination_slug": "salem",
            "departure_date": "2026-12-20",
        },
    )

    assert res.status_code == 400
    assert res.headers["access-control-allow-origin"] == origin


def test_journey_search_validation_rejects_same_city():
    res = client.post(
        "/api/v1/journeys/search",
        json={
            "origin_slug": "salem",
            "destination_slug": "salem",
            "departure_date": "2026-12-20",
        },
    )
    assert res.status_code == 400


def test_salem_to_chennai_comparison_and_scoring():
    res = client.post(
        "/api/v1/journeys/search",
        json={
            "origin_slug": "salem",
            "destination_slug": "chennai",
            "departure_date": "2026-12-20",
            "passengers_adults": 1,
            "sort_by": "price_asc",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["cheapest"] is not None
    # Flight has price_max_inr == 0 (Varies) so must NOT be ranked cheapest
    assert data["cheapest"]["option"]["mode_code"] == "train"
    assert data["cheapest"]["option"]["price_min_inr"] == 180
    assert data["cheapest"]["option"]["price_max_inr"] == 400
    assert data["fastest"] is not None
    assert "Demonstration" in data["data_notice"]
    assert all(
        result["option"]["data_status"] in {"DEMONSTRATION", "ESTIMATED"}
        for result in data["results"]
    )


@pytest.mark.parametrize("mode", ["taxi", "bike"])
def test_supported_estimated_corridor_modes_are_labeled(mode):
    res = client.post(
        "/api/v1/journeys/compare",
        json={
            "origin_slug": "salem",
            "destination_slug": "chennai",
            "departure_date": "2026-12-20",
            "preferred_modes": [mode],
        },
    )

    assert res.status_code == 200
    results = res.json()["results"]
    assert results
    assert all(result["option"]["mode_code"] == mode for result in results)
    assert all(result["option"]["data_status"] == "ESTIMATED" for result in results)


def test_transport_sorting_and_filters():
    res = client.post(
        "/api/v1/journeys/compare",
        json={
            "origin_slug": "salem",
            "destination_slug": "chennai",
            "departure_date": "2026-12-20",
            "sort_by": "duration_asc",
            "max_price_inr": 1000,
            "max_transfers": 0,
        },
    )
    assert res.status_code == 200
    results = res.json()["results"]
    assert len(results) >= 2
    durations = [r["option"]["duration_mins"] for r in results]
    assert durations == sorted(durations)
    for r in results:
        assert r["option"]["price_max_inr"] <= 1000
        assert r["option"]["transfers_count"] == 0


def test_budget_optimizer_calculations():
    res = client.post(
        "/api/v1/budget/optimize",
        json={
            "total_budget_inr": 10000,
            "passengers": 2,
            "days": 3,
            "transport_tier": "budget",
            "accommodation_tier": "mid_range",
            "round_trip": True,
            "overrides": [
                {"category": "Main Transportation", "amount_inr": 560, "value_source": "actual"}
            ],
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["passengers"] == 2
    assert body["per_person_inr"] == round(body["estimated_total_inr"] / 2)
    assert body["remaining_budget_inr"] == 10000 - body["estimated_total_inr"]
    main_item = next(i for i in body["items"] if i["category"] == "Main Transportation")
    assert main_item["amount_inr"] == 560
    assert main_item["value_source"] == "actual"


def test_multimodal_transfer_validation():
    bad_segments = [
        {"mode_code": "walking", "from_label": "A", "to_label": "B", "distance_km": 4.2, "transfer_wait_mins": 0},
        {"mode_code": "train", "from_label": "B", "to_label": "C", "distance_km": 100, "transfer_wait_mins": 2},
        {"mode_code": "metro", "from_label": "C", "to_label": "D", "distance_km": 8, "transfer_wait_mins": 3},
    ]
    res = validate_route_feasibility(bad_segments)
    assert res["feasible"] is False
    assert len(res["warnings"]) >= 2


def test_auth_registration_and_ownership_isolation():
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "second_user@bonvoyage.in",
            "password": "SecurePass#2026",
            "full_name": "Meera Nair",
        },
    )
    assert reg.status_code == 201
    second_token = reg.json()["access_token"]

    traveler_token = _login("traveler@bonvoyage.in", "Traveler@BonVoyage2026!")

    # Traveler creates a trip
    created = client.post(
        "/api/v1/trips",
        headers={"Authorization": f"Bearer {traveler_token}"},
        json={
            "title": "Ooty Weekend",
            "origin_slug": "chennai",
            "destination_slug": "ooty",
            "departure_date": "2026-12-25",
            "passengers": 2,
            "estimated_total_inr": 7500,
        },
    )
    assert created.status_code == 201
    trip_id = created.json()["id"]

    # Second user MUST be denied access (403)
    forbidden = client.get(
        f"/api/v1/trips/{trip_id}",
        headers={"Authorization": f"Bearer {second_token}"},
    )
    assert forbidden.status_code == 403


def test_admin_rbac_enforcement():
    traveler_token = _login("traveler@bonvoyage.in", "Traveler@BonVoyage2026!")
    admin_token = _login("admin@bonvoyage.in", "Admin@BonVoyage2026!")

    denied = client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {traveler_token}"},
    )
    assert denied.status_code == 403

    allowed = client.get(
        "/api/v1/admin/analytics",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert allowed.status_code == 200
    assert allowed.json()["stats_source"] == "real_database_derived"


def test_live_provider_unavailable_honesty():
    res = client.get("/api/v1/live/status")
    assert res.status_code == 200
    data = res.json()
    assert data["overall_status"] == "INTEGRATION_PENDING"
    assert any(p["status"] == "UNAVAILABLE" for p in data["providers"])


def test_ai_chat_multilingual_and_itinerary():
    ai_en = client.post(
        "/api/v1/ai/chat",
        json={"message": "Compare train and bus from Salem to Chennai within ₹5000", "language": "en"},
    )
    assert ai_en.status_code == 200
    assert "transport_comparison" in ai_en.json()["structured_payload"]

    ai_ta = client.post(
        "/api/v1/ai/chat",
        json={"message": "Salem to Chennai cheapest option", "language": "ta"},
    )
    assert ai_ta.status_code == 200
    assert "குறிப்பு" in ai_ta.json()["reply"]

    itin = client.post(
        "/api/v1/itineraries/generate",
        json={
            "origin_slug": "chennai",
            "destination_slug": "ooty",
            "days_count": 3,
            "budget_inr": 9000,
        },
    )
    assert itin.status_code == 200
    assert len(itin.json()["days"]) == 3


def test_booking_redirect_validation():
    bad = client.post(
        "/api/v1/bookings/redirect",
        json={
            "provider_code": "southern_railway",
            "journey_summary": "Salem -> Chennai",
            "estimated_price_inr": 250,
            "target_url": "javascript:alert(1)",
        },
    )
    assert bad.status_code == 400

    good = client.post(
        "/api/v1/bookings/redirect",
        json={
            "provider_code": "southern_railway",
            "journey_summary": "Salem -> Chennai Express",
            "estimated_price_inr": 250,
        },
    )
    assert good.status_code == 200
    assert good.json()["status"] == "redirect_prepared"
    assert "leaving BON VOYAGE" in good.json()["notice"]


def test_detail_endpoints_for_transport_route_attraction_and_stay():
    cmp_res = client.post(
        "/api/v1/journeys/compare",
        json={
            "origin_slug": "salem",
            "destination_slug": "chennai",
            "departure_date": "2026-12-20",
        },
    )
    assert cmp_res.status_code == 200
    first_id = cmp_res.json()["results"][0]["option"]["id"]
    tr_detail = client.get(f"/api/v1/journeys/{first_id}")
    assert tr_detail.status_code == 200
    assert tr_detail.json()["origin_slug"] == "salem"

    routes_res = client.post(
        "/api/v1/routes/plan",
        json={"origin_slug": "salem", "destination_slug": "chennai"},
    )
    assert routes_res.status_code == 200
    route_id = routes_res.json()["routes"][0]["id"]
    rt_detail = client.get(f"/api/v1/routes/{route_id}")
    assert rt_detail.status_code == 200
    assert len(rt_detail.json()["segments"]) >= 1

    attr_list = client.get("/api/v1/attractions?destination=chennai")
    assert attr_list.status_code == 200
    attr_id = attr_list.json()["attractions"][0]["id"]
    attr_detail = client.get(f"/api/v1/attractions/{attr_id}")
    assert attr_detail.status_code == 200
    assert attr_detail.json()["destination_slug"] == "chennai"

    stays_list = client.get("/api/v1/accommodation/search?destination=chennai")
    assert stays_list.status_code == 200
    stay_id = stays_list.json()["accommodations"][0]["id"]
    stay_detail = client.get(f"/api/v1/accommodation/{stay_id}")
    assert stay_detail.status_code == 200
    assert stay_detail.json()["location_slug"] == "chennai"


def test_itinerary_save_edit_and_admin_endpoints():
    traveler_token = _login("traveler@bonvoyage.in", "Traveler@BonVoyage2026!")
    gen = client.post(
        "/api/v1/itineraries/generate",
        headers={"Authorization": f"Bearer {traveler_token}"},
        json={
            "origin_slug": "salem",
            "destination_slug": "chennai",
            "days_count": 2,
            "budget_inr": 6000,
            "save": True,
        },
    )
    assert gen.status_code == 200
    itin_id = gen.json()["id"]

    patched = client.patch(
        f"/api/v1/itineraries/{itin_id}",
        headers={"Authorization": f"Bearer {traveler_token}"},
        json={"title": "Updated Salem to Chennai Plan", "days": gen.json()["days"]},
    )
    assert patched.status_code == 200
    assert patched.json()["title"] == "Updated Salem to Chennai Plan"

    admin_token = _login("admin@bonvoyage.in", "Admin@BonVoyage2026!")
    assert client.get(
        "/api/v1/admin/destinations",
        headers={"Authorization": f"Bearer {admin_token}"},
    ).status_code == 200
    assert client.get(
        "/api/v1/admin/accommodation",
        headers={"Authorization": f"Bearer {admin_token}"},
    ).status_code == 200

    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "traveler@bonvoyage.in", "password": "WrongPassword123"},
    )
    assert bad_login.status_code == 401
