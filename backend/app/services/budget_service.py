from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class ExpenseOverride(BaseModel):
    category: str
    amount_inr: int = Field(ge=0)
    value_source: str = "user_entered"  # actual | user_entered | estimated


class BudgetOptimizeRequest(BaseModel):
    total_budget_inr: int = Field(gt=0)
    passengers: int = Field(default=1, ge=1, le=20)
    days: int = Field(default=3, ge=1, le=30)
    transport_tier: str = "budget"  # budget | balanced | comfort
    accommodation_tier: str = "mid_range"  # budget | mid_range | luxury
    food_tier: str = "standard"  # economical | standard | gourmet
    sightseeing_level: str = "moderate"  # light | moderate | intensive
    round_trip: bool = True
    main_transport_actual_inr: Optional[int] = None
    overrides: List[ExpenseOverride] = Field(default_factory=list)


def optimize_trip_budget(req: BudgetOptimizeRequest) -> Dict:
    pax = req.passengers
    days = req.days

    transport_base = {"budget": 380, "balanced": 750, "comfort": 2800}.get(
        req.transport_tier, 750
    )
    accom_nightly = {"budget": 950, "mid_range": 2400, "luxury": 6500}.get(
        req.accommodation_tier, 2400
    )
    food_daily = {"economical": 350, "standard": 700, "gourmet": 1400}.get(
        req.food_tier, 700
    )
    sight_daily = {"light": 150, "moderate": 350, "intensive": 750}.get(
        req.sightseeing_level, 350
    )

    rooms_needed = max(1, (pax + 1) // 2)
    nights = max(1, days - 1) if days > 1 else 0

    main_transport = (
        req.main_transport_actual_inr
        if req.main_transport_actual_inr is not None
        else transport_base * (1 if req.transport_tier == "comfort" else pax)
    )
    main_source = "actual" if req.main_transport_actual_inr is not None else "estimated"
    return_transport = main_transport if req.round_trip else 0

    items = [
        {
            "category": "Main Transportation",
            "amount_inr": main_transport,
            "value_source": main_source,
            "notes": f"{req.transport_tier.title()} tier outward leg",
        },
        {
            "category": "Return Transportation",
            "amount_inr": return_transport,
            "value_source": "estimated" if req.round_trip else "user_entered",
            "notes": "Round-trip estimate" if req.round_trip else "One-way selected",
        },
        {
            "category": "Local Transportation",
            "amount_inr": days * 220 * max(1, (pax + 1) // 2),
            "value_source": "estimated",
            "notes": "Metro, auto-rickshaw & local bus transfers",
        },
        {
            "category": "Accommodation",
            "amount_inr": nights * accom_nightly * rooms_needed,
            "value_source": "estimated",
            "notes": f"{nights} night(s) × {rooms_needed} room(s) ({req.accommodation_tier})",
        },
        {
            "category": "Food & Dining",
            "amount_inr": days * food_daily * pax,
            "value_source": "estimated",
            "notes": f"{days} day(s) × {pax} traveler(s)",
        },
        {
            "category": "Tourist Entry Fees",
            "amount_inr": days * sight_daily * pax,
            "value_source": "estimated",
            "notes": "Attractions & local sightseeing estimate",
        },
        {
            "category": "Additional Expenses",
            "amount_inr": days * 150 * pax,
            "value_source": "estimated",
            "notes": "Bottled water, tips & incidentals",
        },
    ]

    override_map = {o.category.lower(): o for o in req.overrides}
    for item in items:
        ov = override_map.get(item["category"].lower())
        if ov is not None:
            item["amount_inr"] = ov.amount_inr
            item["value_source"] = ov.value_source

    subtotal = sum(i["amount_inr"] for i in items)
    contingency_ov = override_map.get("contingency allowance")
    contingency = (
        contingency_ov.amount_inr
        if contingency_ov is not None
        else round(subtotal * 0.08)
    )
    items.append(
        {
            "category": "Contingency Allowance",
            "amount_inr": contingency,
            "value_source": contingency_ov.value_source if contingency_ov else "estimated",
            "notes": "Recommended 8% buffer for price fluctuations",
        }
    )

    estimated_total = sum(i["amount_inr"] for i in items)
    remaining = req.total_budget_inr - estimated_total
    per_person = round(estimated_total / pax)

    suggestions: List[str] = []
    if remaining < 0:
        over_by = abs(remaining)
        suggestions.append(
            f"Estimated costs exceed your ₹{req.total_budget_inr:,} budget by ₹{over_by:,}. Consider switching to Rail/Bus or a Budget stay tier."
        )
        if req.accommodation_tier != "budget":
            potential_save = nights * (accom_nightly - 950) * rooms_needed
            if potential_save > 0:
                suggestions.append(
                    f"Switching accommodation to Budget tier could save roughly ₹{potential_save:,}."
                )
        if req.transport_tier == "comfort":
            suggestions.append(
                "Taking an Express Train instead of a private cab can cut intercity transport costs by 60–80%."
            )
    else:
        suggestions.append(
            f"Your plan fits comfortably within budget with ₹{remaining:,} remaining (including contingency)."
        )

    return {
        "total_budget_inr": req.total_budget_inr,
        "estimated_total_inr": estimated_total,
        "remaining_budget_inr": remaining,
        "per_person_inr": per_person,
        "within_budget": remaining >= 0,
        "passengers": pax,
        "days": days,
        "currency_code": "INR",
        "items": items,
        "savings_suggestions": suggestions,
        "methodology_note": (
            "Distinguishes actual/user-entered overrides from calculated estimates. "
            "Verify exact ticket fares and attraction fees on official provider portals."
        ),
    }
