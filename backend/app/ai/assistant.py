import re
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy.orm import Session

from app.models.entities import Location, TouristAttraction, TouristDestination
from app.providers.adapters import search_transport_options
from app.recommendation.engine import evaluate_and_rank_journeys
from app.routing.multimodal import get_or_generate_multimodal_routes
from app.services.budget_service import BudgetOptimizeRequest, optimize_trip_budget
from app.services.itinerary_service import generate_personalized_itinerary


LANGUAGE_TEMPLATES = {
    "en": {
        "header": "Here is what BON VOYAGE found using retrieved travel records and clearly labelled estimates:",
        "disclaimer": "Note: Demonstration and estimated values are shown for planning; verify live fares and availability on authorized booking portals before purchase.",
        "missing_route": "Please mention both a starting city and a destination (for example: 'Salem to Chennai' or 'Chennai to Ooty') so I can compare transport modes and costs.",
    },
    "ta": {
        "header": "BON VOYAGE சேமிக்கப்பட்ட பயணத் தரவுகள் மற்றும் மதிப்பீடுகளின் அடிப்படையில் கண்டறிந்த பரிந்துரைகள்:",
        "disclaimer": "குறிப்பு: இவை திட்டமிடலுக்கான மாதிரி மற்றும் மதிப்பீட்டு கட்டணங்கள் மட்டுமே; முன்பதிவு செய்வதற்கு முன் அதிகாரப்பூர்வ தளத்தில் நேரலை கட்டணத்தை உறுதிப்படுத்தவும்.",
        "missing_route": "பயணத்தை ஒப்பிட தொடக்க நகரத்தையும் சேருமிடத்தையும் குறிப்பிடவும் (எ.கா: 'Salem to Chennai' அல்லது 'Chennai to Ooty').",
    },
    "hi": {
        "header": "BON VOYAGE ने उपलब्ध यात्रा डेटा और स्पष्ट अनुमानित दरों के आधार पर यह विश्लेषण तैयार किया है:",
        "disclaimer": "नोट: ये योजना बनाने के लिए उदाहरणात्मक और अनुमानित दरें हैं; टिकट बुक करने से पहले आधिकारिक पोर्टल पर लाइव किराया और उपलब्धता जांचें।",
        "missing_route": "कृपया प्रारंभिक शहर और गंतव्य दोनों का उल्लेख करें (उदाहरण: 'Salem to Chennai' या 'Chennai to Ooty') ताकि मैं परिवहन और खर्च की तुलना कर सकूं।",
    },
}


def _extract_route_and_params(
    message: str,
    db: Session,
    context_origin: Optional[str],
    context_dest: Optional[str],
) -> Tuple[Optional[Location], Optional[Location], int, Optional[int]]:
    locations = db.query(Location).all()
    lower = message.lower()

    matched: List[Tuple[int, Location]] = []
    for loc in locations:
        for token in (loc.name.lower(), loc.slug.lower()):
            idx = lower.find(token)
            if idx != -1:
                matched.append((idx, loc))
                break

    matched.sort(key=lambda x: x[0])
    origin_loc = matched[0][1] if len(matched) >= 1 else None
    dest_loc = matched[1][1] if len(matched) >= 2 else None

    if len(matched) == 1 and context_origin and not dest_loc:
        dest_loc = origin_loc
        origin_loc = db.query(Location).filter(Location.slug == context_origin).first()

    if not origin_loc and context_origin:
        origin_loc = db.query(Location).filter(Location.slug == context_origin).first()
    if not dest_loc and context_dest:
        dest_loc = db.query(Location).filter(Location.slug == context_dest).first()

    days_match = re.search(r"(\d+)\s*[-\s]?(day|days|நாள்|दिन)", lower)
    days = int(days_match.group(1)) if days_match else 3
    days = max(1, min(10, days))

    budget_match = re.search(r"(?:₹|rs\.?|inr|budget)\s*([0-9,]{3,7})", lower)
    budget = int(budget_match.group(1).replace(",", "")) if budget_match else None

    return origin_loc, dest_loc, days, budget


def process_ai_travel_query(
    db: Session,
    message: str,
    language: str = "en",
    context_origin: Optional[str] = None,
    context_destination: Optional[str] = None,
) -> Dict[str, Any]:
    lang = language if language in LANGUAGE_TEMPLATES else "en"
    tpl = LANGUAGE_TEMPLATES[lang]
    lower = message.lower()

    origin, dest, days, budget = _extract_route_and_params(
        message, db, context_origin, context_destination
    )

    wants_itinerary = any(
        w in lower for w in ("itinerary", "plan", "trip", "days", "weekend", "schedule", "பயணத் திட்டம்", "योजना")
    )
    wants_budget = any(w in lower for w in ("budget", "expense", "cost", "calculate", "spent", "செலவு", "बजट"))
    wants_attractions = any(
        w in lower for w in ("attraction", "tourist", "places", "visit", "sightseeing", "hotel", "stay", "சுற்றுலா", "दर्शनीय")
    )
    wants_multimodal = any(w in lower for w in ("combine", "multimodal", "metro", "auto", "route"))

    cards: Dict[str, Any] = {}
    lines: List[str] = [tpl["header"]]

    if origin and dest and origin.slug != dest.slug:
        options = search_transport_options(db, origin.slug, dest.slug, "2026-12-20")
        rec = evaluate_and_rank_journeys(options, budget_inr=budget)
        cards["transport_comparison"] = [
            {
                "mode": r.option.mode_label,
                "provider": r.option.provider_name,
                "service": r.option.service_name,
                "price_range": (
                    f"₹{r.option.price_min_inr:,}–₹{r.option.price_max_inr:,}"
                    if r.option.price_max_inr > 0
                    else "Varies"
                ),
                "duration": f"{r.option.duration_mins // 60}h {r.option.duration_mins % 60}m",
                "highlight": r.option.highlight_tag,
                "badges": r.badges,
                "data_status": r.option.data_status.value,
            }
            for r in rec.ranked_options[:5]
        ]
        lines.append(f"**{origin.name} → {dest.name}**: {rec.ai_summary_text}")

        if wants_multimodal:
            routes = get_or_generate_multimodal_routes(db, origin.slug, dest.slug)
            cards["multimodal_routes"] = routes[:3]
            lines.append(
                f"Prepared {len(routes[:3])} schematic/estimated multimodal combinations (e.g., {routes[0]['title'] if routes else 'Train + Metro'})."
            )

        if wants_budget or budget:
            target_budget = budget or 8000
            budget_res = optimize_trip_budget(
                BudgetOptimizeRequest(total_budget_inr=target_budget, days=days)
            )
            cards["budget_summary"] = budget_res
            lines.append(
                f"Estimated {days}-day total expenses: ₹{budget_res['estimated_total_inr']:,} "
                f"against ₹{target_budget:,} budget ({'within budget' if budget_res['within_budget'] else 'over budget'})."
            )

        if wants_itinerary:
            itin = generate_personalized_itinerary(
                db,
                origin.slug,
                dest.slug,
                days_count=days,
                budget_inr=budget or 10000,
            )
            cards["itinerary"] = itin
            lines.append(
                f"Generated an editable {days}-day itinerary for {dest.name} (est. ₹{itin['estimated_total_inr']:,})."
            )
    else:
        if not (wants_attractions and (dest or origin)):
            lines.append(tpl["missing_route"])

    focus_loc = dest or origin
    if focus_loc and (wants_attractions or not origin or not dest):
        guide = (
            db.query(TouristDestination)
            .filter(TouristDestination.slug == focus_loc.slug)
            .first()
        )
        if guide:
            attrs = (
                db.query(TouristAttraction)
                .filter(TouristAttraction.destination_id == guide.id)
                .limit(4)
                .all()
            )
            cards["tourist_destinations"] = [
                {
                    "destination": guide.title,
                    "slug": guide.slug,
                    "best_season": guide.best_season,
                    "attractions": [
                        {
                            "name": a.name,
                            "category": a.category,
                            "duration_mins": a.suggested_duration_mins,
                            "entry_fee_note": (
                                f"~₹{a.entry_fee_inr}" if a.entry_fee_inr is not None else a.entry_fee_note
                            ),
                        }
                        for a in attrs
                    ],
                }
            ]
            lines.append(
                f"Top curated attractions in {guide.title}: "
                + ", ".join(a.name for a in attrs)
                + "."
            )

    lines.append(tpl["disclaimer"])
    return {
        "reply": "\n\n".join(lines),
        "language": lang,
        "extracted_context": {
            "origin_slug": origin.slug if origin else None,
            "destination_slug": dest.slug if dest else None,
            "days": days,
            "budget_inr": budget,
        },
        "structured_payload": cards,
    }
