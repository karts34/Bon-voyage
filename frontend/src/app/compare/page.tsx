"use client";

import React, { Suspense, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  Filter,
  Scale,
  Sparkles,
  Train,
} from "lucide-react";
import { TransportCostBarChart } from "@/components/budget/BudgetCharts";
import { AppShell } from "@/components/layouts/AppShell";
import { JourneySearchPanel } from "@/components/transport/JourneySearchPanel";
import { Button } from "@/components/ui/Button";
import { RangeSlider, SelectDropdown } from "@/components/ui/Input";
import {
  Badge,
  Card,
  DataStatusBadge,
  GlassPanel,
  Modal,
} from "@/components/ui/Surface";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatDuration, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

interface JourneyOption {
  id: string;
  mode_code: string;
  mode_label: string;
  provider_code: string;
  provider_name: string;
  service_name: string;
  origin_slug: string;
  origin_name: string;
  destination_slug: string;
  destination_name: string;
  departure_time: string;
  arrival_time: string;
  duration_mins: number;
  distance_km: number;
  price_min_inr: number;
  price_max_inr: number;
  transfers_count: number;
  availability_status: string;
  highlight_tag: string;
  booking_provider: string;
  booking_url: string;
  data_status: string;
  source_name: string;
  last_updated: string;
  notes: string;
}

interface RankedItem {
  option: JourneyOption;
  total_score: number;
  badges: string[];
  explanation: string;
}

interface CompareResponse {
  origin_slug: string;
  destination_slug: string;
  departure_date: string;
  passengers: number;
  data_notice: string;
  cheapest?: RankedItem;
  fastest?: RankedItem;
  best_overall?: RankedItem;
  ai_summary_text: string;
  results: RankedItem[];
}

const MODE_IMAGE_MAP: Record<string, string> = {
  train: "/images/transport/train.webp",
  bus: "/images/transport/bus.webp",
  flight: "/images/transport/flight.webp",
  metro: "/images/transport/metro.webp",
  car: "/images/transport/car.webp",
  taxi: "/images/transport/taxi.webp",
  auto: "/images/transport/auto.webp",
  bike: "/images/transport/bike.webp",
  ferry: "/images/transport/ferry.webp",
};

function CompareContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, pushToast } = useApp();

  const fromSlug = params.get("from") || "salem";
  const toSlug = params.get("to") || "chennai";
  const dateStr = params.get("date") || "2026-12-20";
  const adults = Number(params.get("adults") || 1);
  const children = Number(params.get("children") || 0);
  const modeParam = params.get("mode") || "all";
  const prefParam = params.get("pref") || "balanced";
  const budgetParam = params.get("budget") ? Number(params.get("budget")) : undefined;

  const [sortBy, setSortBy] = useState("recommended");
  const [maxPrice, setMaxPrice] = useState(10000);
  const [maxTransfers, setMaxTransfers] = useState("any");
  const [departureWindow, setDepartureWindow] = useState("any");
  const [costWeight, setCostWeight] = useState(40);
  const [durationWeight, setDurationWeight] = useState(30);
  const [selectedModes, setSelectedModes] = useState<string[]>(
    modeParam !== "all" ? [modeParam] : []
  );
  const [modifyOpen, setModifyOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<RankedItem | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      "compare",
      fromSlug,
      toSlug,
      dateStr,
      adults,
      children,
      selectedModes,
      prefParam,
      sortBy,
      maxPrice,
      maxTransfers,
      budgetParam,
      costWeight,
      durationWeight,
    ],
    queryFn: () => {
      const rem = Math.max(0, 100 - costWeight - durationWeight);
      const convW = Math.round(rem * 0.67);
      const transW = Math.max(0, rem - convW);
      return apiRequest<CompareResponse>("/journeys/compare", {
        method: "POST",
        body: JSON.stringify({
          origin_slug: fromSlug,
          destination_slug: toSlug,
          departure_date: dateStr,
          passengers_adults: adults,
          passengers_children: children,
          budget_inr: budgetParam,
          preferred_modes: selectedModes.length ? selectedModes : null,
          preference_profile: prefParam,
          weights: {
            cost: costWeight / 100,
            duration: durationWeight / 100,
            convenience: convW / 100,
            transfers: transW / 100,
          },
          sort_by: sortBy,
          max_price_inr: maxPrice < 10000 ? maxPrice : null,
          max_transfers: maxTransfers !== "any" ? Number(maxTransfers) : null,
        }),
      });
    },
  });

  const results = useMemo(() => {
    const raw = data?.results || [];
    if (departureWindow === "any") return raw;
    return raw.filter((r) => {
      const dep = r.option.departure_time;
      const hour = Number(dep.split(":")[0]);
      if (Number.isNaN(hour)) return true; // Flexible / Check Live
      if (departureWindow === "morning") return hour >= 5 && hour < 12;
      if (departureWindow === "afternoon") return hour >= 12 && hour < 18;
      return hour >= 18 || hour < 5;
    });
  }, [data?.results, departureWindow]);

  const chartData = useMemo(
    () =>
      results
        .filter((r) => r.option.price_max_inr > 0)
        .slice(0, 6)
        .map((r) => ({
          name: r.option.mode_label,
          price: Math.round((r.option.price_min_inr + r.option.price_max_inr) / 2),
          durationHrs: Number((r.option.duration_mins / 60).toFixed(1)),
        })),
    [results]
  );

  const toggleModeFilter = (code: string) => {
    setSelectedModes((prev) =>
      prev.includes(code) ? prev.filter((m) => m !== code) : [...prev, code]
    );
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleSaveTrip = async (item: RankedItem) => {
    if (!user) {
      pushToast({
        title: "Sign in to save trips",
        description: "Guest searches don't require login; sign in to save to My Trips.",
        variant: "info",
      });
      router.push("/login");
      return;
    }
    try {
      const estPrice =
        item.option.price_max_inr > 0
          ? Math.round((item.option.price_min_inr + item.option.price_max_inr) / 2)
          : 0;
      await apiRequest("/trips", {
        method: "POST",
        body: JSON.stringify({
          title: `${item.option.origin_name} → ${item.option.destination_name} (${item.option.mode_label})`,
          origin_slug: item.option.origin_slug,
          destination_slug: item.option.destination_slug,
          departure_date: dateStr,
          passengers: adults + children,
          estimated_total_inr: estPrice,
          selected_mode: item.option.mode_code,
          notes: item.option.service_name,
        }),
      });
      pushToast({ title: "Saved to My Trips", variant: "success" });
    } catch (err) {
      pushToast({ title: "Could not save trip", description: (err as Error).message, variant: "error" });
    }
  };

  const handleBookRedirect = (opt: JourneyOption) => {
    const estPrice =
      opt.price_max_inr > 0 ? Math.round((opt.price_min_inr + opt.price_max_inr) / 2) : 0;
    const q = new URLSearchParams({
      providerCode: opt.provider_code,
      providerName: opt.booking_provider,
      summary: `${opt.service_name} (${opt.origin_name} → ${opt.destination_name})`,
      price: String(estPrice),
      url: opt.booking_url,
      status: opt.data_status,
    });
    router.push(`/booking-summary?${q.toString()}`);
  };

  const filtersBody = (
    <div className="space-y-5">
      <div>
        <h3 className="font-heading font-bold text-sm mb-2.5">Transport Modes</h3>
        <div className="space-y-2">
          {["train", "bus", "car", "flight", "bike"].map((m) => (
            <label key={m} className="flex items-center gap-2.5 text-sm cursor-pointer capitalize">
              <input
                type="checkbox"
                checked={selectedModes.includes(m)}
                onChange={() => toggleModeFilter(m)}
                className="h-4 w-4 accent-[#4169FF]"
              />
              <span>{m === "car" ? "Car / Taxi" : m}</span>
            </label>
          ))}
        </div>
      </div>

      <RangeSlider
        label="Max Price Cap"
        min={300}
        max={10000}
        step={100}
        value={maxPrice}
        valueLabel={maxPrice >= 10000 ? "No Limit" : formatINR(maxPrice)}
        onChange={setMaxPrice}
      />

      <SelectDropdown
        label="Transfers"
        value={maxTransfers}
        onChange={setMaxTransfers}
        options={[
          { value: "any", label: "Any Transfers" },
          { value: "0", label: "Direct (0 Transfers)" },
          { value: "1", label: "Up to 1 Transfer" },
        ]}
      />

      <SelectDropdown
        label="Departure Time"
        value={departureWindow}
        onChange={setDepartureWindow}
        options={[
          { value: "any", label: "Any Departure Time" },
          { value: "morning", label: "Morning (05:00–11:59)" },
          { value: "afternoon", label: "Afternoon (12:00–17:59)" },
          { value: "night", label: "Evening / Overnight" },
        ]}
      />

      <div className="pt-2 border-t border-aurora-border-default space-y-3">
        <div className="text-xs font-semibold text-aurora-text-muted uppercase tracking-wider">
          AI Ranking Weights
        </div>
        <RangeSlider
          label="Cost Weight"
          min={10}
          max={70}
          step={5}
          value={costWeight}
          valueLabel={`${costWeight}%`}
          onChange={setCostWeight}
        />
        <RangeSlider
          label="Speed Weight"
          min={10}
          max={70}
          step={5}
          value={durationWeight}
          valueLabel={`${durationWeight}%`}
          onChange={(v) => setDurationWeight(Math.min(v, 90 - costWeight))}
        />
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="w-full"
        onClick={() => {
          setSelectedModes([]);
          setMaxPrice(10000);
          setMaxTransfers("any");
          setDepartureWindow("any");
          setCostWeight(40);
          setDurationWeight(30);
        }}
      >
        Reset Filters
      </Button>
    </div>
  );

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 space-y-6">
        {/* Top Search Bar Summary */}
        <GlassPanel className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading font-bold text-xl sm:text-2xl capitalize">
                {fromSlug} → {toSlug}
              </h1>
              <DataStatusBadge status="DEMONSTRATION" />
            </div>
            <p className="text-xs text-aurora-text-secondary">
              Date: {dateStr} · {adults + children} Passenger(s) · Priority: {prefParam} · Illustrative estimates only — Not live fares or confirmed schedules.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="lg:hidden"
              leftIcon={<Filter className="h-4 w-4" />}
              onClick={() => setMobileFiltersOpen(true)}
            >
              Filters
            </Button>
            <Button size="sm" onClick={() => setModifyOpen((v) => !v)}>
              {modifyOpen ? "Hide Search" : "Modify Search"}
            </Button>
          </div>
        </GlassPanel>

        {modifyOpen && (
          <JourneySearchPanel
            compact
            initialValues={{
              origin: fromSlug,
              destination: toSlug,
              departureDate: dateStr,
              adults,
              childrenCount: children,
              mode: modeParam,
              preference: prefParam,
            }}
            onSearchSubmit={(vals) => {
              setModifyOpen(false);
              const q = new URLSearchParams({
                from: vals.origin,
                to: vals.destination,
                date: vals.departureDate,
                adults: String(vals.adults),
                children: String(vals.childrenCount),
                mode: vals.mode,
                pref: vals.preference,
              });
              if (vals.budget) q.set("budget", vals.budget);
              router.push(`/compare?${q.toString()}`);
            }}
          />
        )}

        {/* 3-Column Comparison Layout (240px filters / flexible results / 300px AI panel) */}
        <div className="grid grid-cols-1 lg:grid-cols-[245px_minmax(0,1fr)_300px] gap-6 items-start">
          {/* Left Filter Sidebar */}
          <aside className="hidden lg:block">
            <Card className="p-5">{filtersBody}</Card>
          </aside>

          {/* Main Results */}
          <div className="space-y-4 min-w-0">
            {/* Horizontal Transport Tabs + Sorting Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                { id: "all", label: "All" },
                { id: "train", label: "Train" },
                { id: "bus", label: "Bus" },
                { id: "flight", label: "Flight" },
                { id: "metro", label: "Metro" },
                { id: "taxi", label: "Taxi" },
                { id: "car", label: "Car" },
                { id: "bike", label: "Bike" },
              ].map((t) => {
                const active =
                  (t.id === "all" && selectedModes.length === 0) ||
                  selectedModes.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedModes(t.id === "all" ? [] : [t.id])}
                    className={`min-h-[38px] px-3 rounded-sm text-xs font-medium shrink-0 border transition-colors ${
                      active
                        ? "bg-aurora-primary text-aurora-text-primary border-aurora-border-active"
                        : "bg-aurora-bg-card border-aurora-border-default text-aurora-text-secondary"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "price_asc", label: "Cheapest" },
                  { id: "duration_asc", label: "Fastest" },
                  { id: "transfers_asc", label: "Fewest Transfers" },
                  { id: "recommended", label: "Best Match" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id)}
                    className={`px-3 py-1.5 rounded-sm text-xs font-medium border ${
                      sortBy === s.id
                        ? "bg-aurora-bg-elevated text-aurora-accent-cyan border-aurora-border-active"
                        : "bg-aurora-bg-secondary border-aurora-border-default text-aurora-text-muted"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <Badge tone="violet">Demo Estimates</Badge>
            </div>

            {isLoading && (
              <div className="space-y-4">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
            )}

            {isError && (
              <ErrorState
                message={(error as Error)?.message || "Could not compare journeys."}
                onRetry={() => refetch()}
              />
            )}

            {!isLoading && !isError && results.length === 0 && (
              <EmptyState
                title="No matching journeys"
                description="Try relaxing your price cap or transport mode filters."
                actionLabel="Reset Filters"
                onAction={() => {
                  setSelectedModes([]);
                  setMaxPrice(10000);
                  setMaxTransfers("any");
                }}
              />
            )}

            {results.map((item) => {
              const opt = item.option;
              const isSelectedForCompare = compareIds.includes(opt.id);
              const priceText =
                opt.price_max_inr > 0
                  ? `${formatINR(opt.price_min_inr)} – ${formatINR(opt.price_max_inr)}`
                  : "Varies";

              return (
                <Card key={opt.id} className="overflow-hidden">
                  <div className="grid grid-cols-1 sm:grid-cols-12">
                    <div className="relative sm:col-span-4 h-40 sm:h-auto bg-aurora-bg-secondary">
                      <Image
                        src={MODE_IMAGE_MAP[opt.mode_code] || "/images/transport/train.webp"}
                        alt={opt.mode_label}
                        fill
                        sizes="(max-width: 640px) 100vw, 25vw"
                        className="object-cover"
                      />
                      <div className="absolute top-2.5 left-2.5">
                        <DataStatusBadge status={opt.data_status} />
                      </div>
                    </div>

                    <div className="sm:col-span-8 p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <Badge tone="info">{opt.mode_label}</Badge>
                            <Badge tone="violet">{opt.highlight_tag}</Badge>
                            {item.badges.slice(0, 2).map((b) => (
                              <Badge key={b} tone="success">
                                {b}
                              </Badge>
                            ))}
                          </div>
                          <h2 className="font-heading font-bold text-base text-aurora-text-primary">
                            {opt.service_name}
                          </h2>
                          <p className="text-xs text-aurora-text-muted">{opt.provider_name}</p>
                        </div>

                        <div className="text-right">
                          <div className="text-xl font-bold text-aurora-accent-cyan tabular-nums">
                            {priceText}
                          </div>
                          <div className="text-xs text-aurora-text-secondary tabular-nums inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDuration(opt.duration_mins)}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs bg-aurora-bg-secondary/70 rounded-md p-2.5 border border-aurora-border-default">
                        <div>
                          <span className="text-aurora-text-muted block">Departure</span>
                          <span className="font-semibold tabular-nums">{opt.departure_time}</span>
                        </div>
                        <div>
                          <span className="text-aurora-text-muted block">Arrival</span>
                          <span className="font-semibold tabular-nums">{opt.arrival_time}</span>
                        </div>
                        <div>
                          <span className="text-aurora-text-muted block">Transfers</span>
                          <span className="font-semibold tabular-nums">
                            {opt.transfers_count} · {opt.distance_km} km
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-aurora-text-muted">
                        <span>{opt.availability_status}</span>
                        <span>Score: {item.total_score}/100</span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button size="sm" onClick={() => handleBookRedirect(opt)} rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                          Book via Provider
                        </Button>
                        <Link href={`/transport/${opt.id}`}>
                          <Button size="sm" variant="secondary">
                            View Details
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant={isSelectedForCompare ? "cyan" : "ghost"}
                          leftIcon={isSelectedForCompare ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                          onClick={() => toggleCompare(opt.id)}
                        >
                          {isSelectedForCompare ? "Selected" : "Compare"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<Bookmark className="h-3.5 w-3.5" />}
                          onClick={() => handleSaveTrip(item)}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}

            {chartData.length > 0 && (
              <Card className="p-5 space-y-3">
                <h3 className="font-heading font-bold text-base">
                  Estimated Price Comparison (INR)
                </h3>
                <TransportCostBarChart data={chartData} />
              </Card>
            )}
          </div>

          {/* Right Sidebar: AI Recommendation & Multimodal Link */}
          <aside className="space-y-4">
            <GlassPanel className="p-5 space-y-4">
              <div className="flex items-center gap-2 text-aurora-accent-cyan">
                <Sparkles className="h-5 w-5" />
                <h2 className="font-heading font-bold text-base text-aurora-text-primary">
                  BON VOYAGE AI Pick
                </h2>
              </div>
              {data?.ai_summary_text && (
                <p className="text-xs text-aurora-text-secondary leading-relaxed">
                  {data.ai_summary_text}
                </p>
              )}
              {data?.best_overall && (
                <div className="p-3 rounded-md bg-aurora-bg-secondary border border-aurora-border-active/40 space-y-1">
                  <div className="text-[11px] text-aurora-accent-cyan font-semibold">
                    Best Overall Match
                  </div>
                  <div className="font-bold text-sm">{data.best_overall.option.service_name}</div>
                  <div className="text-xs text-aurora-text-muted tabular-nums">
                    Score {data.best_overall.total_score}/100 ·{" "}
                    {formatDuration(data.best_overall.option.duration_mins)}
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-2 border-t border-aurora-border-default">
                <Link href={`/route-planner?from=${fromSlug}&to=${toSlug}`} className="block">
                  <Button variant="secondary" size="sm" className="w-full" leftIcon={<Train className="h-4 w-4" />}>
                    Open Multimodal Map
                  </Button>
                </Link>
                <Link href={`/budget-optimizer`} className="block">
                  <Button variant="ghost" size="sm" className="w-full">
                    Estimate Full Trip Budget →
                  </Button>
                </Link>
              </div>
            </GlassPanel>
          </aside>
        </div>
      </div>

      {/* Mobile Filters Modal */}
      <Modal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Transport Options"
      >
        {filtersBody}
      </Modal>

      {/* Details Modal */}
      <Modal
        open={!!detailItem}
        onClose={() => setDetailItem(null)}
        title={detailItem?.option.service_name || "Transport Details"}
      >
        {detailItem && (
          <div className="space-y-4 text-sm">
            <DataStatusBadge status={detailItem.option.data_status} />
            <p className="text-aurora-text-secondary">{detailItem.explanation}</p>
            <div className="grid grid-cols-2 gap-3 bg-aurora-bg-secondary p-3 rounded-md border border-aurora-border-default text-xs">
              <div><span className="text-aurora-text-muted block">Source</span>{detailItem.option.source_name}</div>
              <div><span className="text-aurora-text-muted block">Booking Partner</span>{detailItem.option.booking_provider}</div>
              <div><span className="text-aurora-text-muted block">Availability</span>{detailItem.option.availability_status}</div>
              <div><span className="text-aurora-text-muted block">Distance</span>{detailItem.option.distance_km} km</div>
            </div>
            {detailItem.option.notes && (
              <p className="text-xs text-aurora-status-warning">{detailItem.option.notes}</p>
            )}
            <Button className="w-full" onClick={() => handleBookRedirect(detailItem.option)}>
              Proceed to Booking Summary
            </Button>
          </div>
        )}
      </Modal>

      {/* Side-by-side Compare Tray */}
      {compareIds.length >= 2 && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40">
          <GlassPanel className="px-4 py-2.5 flex items-center gap-3 shadow-aurora-glow">
            <span className="text-xs font-medium">{compareIds.length} selected for comparison</span>
            <Button size="sm" variant="cyan" onClick={() => setCompareModalOpen(true)}>
              Compare Side-by-Side
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCompareIds([])}>
              Clear
            </Button>
          </GlassPanel>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      <Modal
        open={compareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        title="Side-by-Side Transport Comparison"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-aurora-text-muted border-b border-aurora-border-default">
              <tr>
                <th className="py-2 pr-3">Metric</th>
                {results
                  .filter((r) => compareIds.includes(r.option.id))
                  .map((r) => (
                    <th key={r.option.id} className="py-2 px-2 text-aurora-text-primary">
                      {r.option.mode_label}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-aurora-border-default">
              <tr>
                <td className="py-2 pr-3 text-aurora-text-muted">Service</td>
                {results
                  .filter((r) => compareIds.includes(r.option.id))
                  .map((r) => (
                    <td key={r.option.id} className="py-2 px-2 font-medium">{r.option.service_name}</td>
                  ))}
              </tr>
              <tr>
                <td className="py-2 pr-3 text-aurora-text-muted">Est. Price</td>
                {results
                  .filter((r) => compareIds.includes(r.option.id))
                  .map((r) => (
                    <td key={r.option.id} className="py-2 px-2 font-bold text-aurora-accent-cyan tabular-nums">
                      {r.option.price_max_inr > 0
                        ? `${formatINR(r.option.price_min_inr)}–${formatINR(r.option.price_max_inr)}`
                        : "Varies"}
                    </td>
                  ))}
              </tr>
              <tr>
                <td className="py-2 pr-3 text-aurora-text-muted">Duration</td>
                {results
                  .filter((r) => compareIds.includes(r.option.id))
                  .map((r) => (
                    <td key={r.option.id} className="py-2 px-2 tabular-nums">
                      {formatDuration(r.option.duration_mins)}
                    </td>
                  ))}
              </tr>
              <tr>
                <td className="py-2 pr-3 text-aurora-text-muted">Transfers</td>
                {results
                  .filter((r) => compareIds.includes(r.option.id))
                  .map((r) => (
                    <td key={r.option.id} className="py-2 px-2 tabular-nums">
                      {r.option.transfers_count}
                    </td>
                  ))}
              </tr>
              <tr>
                <td className="py-2 pr-3 text-aurora-text-muted">AI Score</td>
                {results
                  .filter((r) => compareIds.includes(r.option.id))
                  .map((r) => (
                    <td key={r.option.id} className="py-2 px-2 font-bold tabular-nums">
                      {r.total_score}/100
                    </td>
                  ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </AppShell>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="p-8"><SkeletonCard /></div>}>
      <CompareContent />
    </Suspense>
  );
}
