from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from app.providers.base import DataStatus, NormalizedJourneyOption


class RecommendationWeights(BaseModel):
    cost: float = Field(default=0.40, ge=0.0, le=1.0)
    duration: float = Field(default=0.30, ge=0.0, le=1.0)
    convenience: float = Field(default=0.20, ge=0.0, le=1.0)
    transfers: float = Field(default=0.10, ge=0.0, le=1.0)


class RankedJourney(BaseModel):
    option: NormalizedJourneyOption
    total_score: float
    cost_score: float
    duration_score: float
    convenience_score: float
    transfers_score: float
    badges: List[str] = Field(default_factory=list)
    explanation: str


class RecommendationSummary(BaseModel):
    cheapest: Optional[RankedJourney] = None
    fastest: Optional[RankedJourney] = None
    fewest_transfers: Optional[RankedJourney] = None
    most_convenient: Optional[RankedJourney] = None
    best_overall: Optional[RankedJourney] = None
    ranked_options: List[RankedJourney] = Field(default_factory=list)
    excluded_options: List[Dict[str, Any]] = Field(default_factory=list)
    ai_summary_text: str


def _midpoint_price(opt: NormalizedJourneyOption) -> Optional[float]:
    if opt.price_min_inr <= 0 and opt.price_max_inr <= 0:
        return None
    low = opt.price_min_inr if opt.price_min_inr > 0 else opt.price_max_inr
    high = opt.price_max_inr if opt.price_max_inr > 0 else opt.price_min_inr
    return (low + high) / 2.0 + opt.additional_fees_inr


def evaluate_and_rank_journeys(
    options: List[NormalizedJourneyOption],
    weights: Optional[RecommendationWeights] = None,
    budget_inr: Optional[int] = None,
) -> RecommendationSummary:
    """
    Deterministic weighted journey recommendation engine.
    Default weights: 40% Cost, 30% Duration, 20% Convenience, 10% Transfers.
    Filters out unavailable or unpriced options from price-based awards.
    """
    w = weights or RecommendationWeights()
    weight_sum = w.cost + w.duration + w.convenience + w.transfers
    if weight_sum <= 0:
        w = RecommendationWeights()
        weight_sum = 1.0
    wc = w.cost / weight_sum
    wd = w.duration / weight_sum
    wv = w.convenience / weight_sum
    wt = w.transfers / weight_sum

    valid_options: List[NormalizedJourneyOption] = []
    excluded: List[Dict[str, Any]] = []

    for opt in options:
        if not opt.is_available or opt.data_status == DataStatus.UNAVAILABLE:
            excluded.append({"id": opt.id, "service_name": opt.service_name, "reason": "Provider unavailable"})
            continue
        if opt.duration_mins <= 0:
            excluded.append({"id": opt.id, "service_name": opt.service_name, "reason": "Missing duration"})
            continue
        valid_options.append(opt)

    if not valid_options:
        return RecommendationSummary(
            excluded_options=excluded,
            ai_summary_text="No valid journey options are currently available for ranking. Check provider status or broaden filters.",
        )

    priced_values = [p for o in valid_options if (p := _midpoint_price(o)) is not None]
    min_p = min(priced_values) if priced_values else 0.0
    max_p = max(priced_values) if priced_values else 1.0

    durations = [float(o.total_journey_duration_mins) for o in valid_options]
    min_d, max_d = min(durations), max(durations)

    transfers = [float(o.transfers_count) for o in valid_options]
    min_t, max_t = min(transfers), max(transfers)

    ranked: List[RankedJourney] = []
    for opt in valid_options:
        mid_p = _midpoint_price(opt)
        if mid_p is None:
            # Explicit handling for missing/variable price (e.g. connecting flight without live API)
            cost_norm = 0.25
        elif max_p == min_p:
            cost_norm = 1.0
        else:
            cost_norm = 1.0 - (mid_p - min_p) / (max_p - min_p)

        if budget_inr and mid_p is not None and mid_p > budget_inr:
            cost_norm = max(0.0, cost_norm * 0.45)

        dur_norm = 1.0 if max_d == min_d else 1.0 - (opt.total_journey_duration_mins - min_d) / (max_d - min_d)
        trans_norm = 1.0 if max_t == min_t else 1.0 - (opt.transfers_count - min_t) / (max_t - min_t)
        conv_norm = max(0.0, min(1.0, opt.convenience_score))

        total = round((wc * cost_norm + wd * dur_norm + wv * conv_norm + wt * trans_norm) * 100, 1)

        price_desc = (
            f"₹{opt.price_min_inr:,}–₹{opt.price_max_inr:,}"
            if mid_p is not None
            else "Price varies (check live provider)"
        )
        explanation = (
            f"{opt.mode_label} ({opt.provider_name}): {price_desc}, "
            f"approx. {opt.total_journey_duration_mins // 60}h {opt.total_journey_duration_mins % 60}m, "
            f"{opt.transfers_count} transfer(s). Data status: {opt.data_status.value}."
        )
        ranked.append(
            RankedJourney(
                option=opt,
                total_score=total,
                cost_score=round(cost_norm * 100, 1),
                duration_score=round(dur_norm * 100, 1),
                convenience_score=round(conv_norm * 100, 1),
                transfers_score=round(trans_norm * 100, 1),
                badges=[],
                explanation=explanation,
            )
        )

    ranked.sort(key=lambda r: r.total_score, reverse=True)

    priced_ranked = [r for r in ranked if _midpoint_price(r.option) is not None]
    cheapest = min(priced_ranked, key=lambda r: _midpoint_price(r.option) or 1e9) if priced_ranked else None
    fastest = min(ranked, key=lambda r: r.option.total_journey_duration_mins)
    fewest_transfers = min(ranked, key=lambda r: (r.option.transfers_count, r.option.total_journey_duration_mins))
    most_convenient = max(ranked, key=lambda r: r.option.convenience_score)
    best_overall = ranked[0]

    if cheapest:
        cheapest.badges.append("Cheapest")
    if fastest:
        fastest.badges.append("Fastest")
    if fewest_transfers:
        fewest_transfers.badges.append("Fewest Transfers")
    if most_convenient:
        most_convenient.badges.append("Most Convenient")
    if best_overall:
        best_overall.badges.append("Best Overall Match")

    # Build grounded summary text without fabricating live facts
    summary_parts = []
    if cheapest:
        summary_parts.append(
            f"{cheapest.option.mode_label} is the most economical priced option (~₹{cheapest.option.price_min_inr:,}–₹{cheapest.option.price_max_inr:,})"
        )
    if fastest and (not cheapest or fastest.option.id != cheapest.option.id):
        summary_parts.append(
            f"while {fastest.option.mode_label} is fastest (~{fastest.option.total_journey_duration_mins // 60}h {fastest.option.total_journey_duration_mins % 60}m)"
        )
    summary_text = (
        ", ".join(summary_parts)
        + ". Based on your preference weights, "
        + f"{best_overall.option.service_name} ranks #1 overall ({best_overall.total_score}/100). "
        + "Note: Figures marked DEMONSTRATION or ESTIMATED are illustrative until live provider APIs are connected."
    )

    return RecommendationSummary(
        cheapest=cheapest,
        fastest=fastest,
        fewest_transfers=fewest_transfers,
        most_convenient=most_convenient,
        best_overall=best_overall,
        ranked_options=ranked,
        excluded_options=excluded,
        ai_summary_text=summary_text,
    )
