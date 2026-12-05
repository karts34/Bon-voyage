"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, LocateFixed, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  InputField,
  LocationAutocomplete,
  LocationOption,
  PassengerSelector,
  SelectDropdown,
} from "@/components/ui/Input";
import { GlassPanel } from "@/components/ui/Surface";
import { useApp } from "@/stores/app-provider";

const MODE_TABS = [
  { id: "all", label: "All" },
  { id: "train", label: "Train" },
  { id: "bus", label: "Bus" },
  { id: "flight", label: "Flight" },
  { id: "metro", label: "Metro" },
  { id: "taxi", label: "Taxi" },
  { id: "car", label: "Car" },
  { id: "bike", label: "Bike" },
];

const POPULAR_ROUTES = [
  { origin: "salem", originName: "Salem", dest: "chennai", destName: "Chennai" },
  { origin: "chennai", originName: "Chennai", dest: "ooty", destName: "Ooty" },
  { origin: "chennai", originName: "Chennai", dest: "bengaluru", destName: "Bengaluru" },
  { origin: "bengaluru", originName: "Bengaluru", dest: "mysuru", destName: "Mysuru" },
];

export interface SearchFormValues {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  adults: number;
  childrenCount: number;
  budget: string;
  mode: string;
  tripType: "one_way" | "round_trip";
  preference: string;
}

export function JourneySearchPanel({
  initialValues,
  onSearchSubmit,
  compact = false,
}: {
  initialValues?: Partial<SearchFormValues>;
  onSearchSubmit?: (values: SearchFormValues) => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const { pushToast, t } = useApp();

  const [origin, setOrigin] = useState(initialValues?.origin || "salem");
  const [destination, setDestination] = useState(initialValues?.destination || "chennai");
  const [departureDate, setDepartureDate] = useState(
    initialValues?.departureDate || "2026-12-20"
  );
  const [returnDate, setReturnDate] = useState(initialValues?.returnDate || "");
  const [tripType, setTripType] = useState<"one_way" | "round_trip">(
    initialValues?.tripType || "one_way"
  );
  const [adults, setAdults] = useState(initialValues?.adults || 1);
  const [childrenCount, setChildrenCount] = useState(initialValues?.childrenCount || 0);
  const [budget, setBudget] = useState(initialValues?.budget || "3000");
  const [mode, setMode] = useState(initialValues?.mode || "all");
  const [preference, setPreference] = useState(initialValues?.preference || "balanced");
  const [recentSearches, setRecentSearches] = useState<
    { origin: string; destination: string }[]
  >([]);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bv_recent_searches");
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch {
      // ignore localStorage read errors
    }
  }, []);

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
    setValidationError("");
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      pushToast({
        title: "Geolocation unavailable",
        description: "Your browser does not support location detection.",
        variant: "warning",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        // Map nearest supported South/North India hub explicitly
        const hubs = [
          { slug: "chennai", name: "Chennai", lat: 13.08, lng: 80.27 },
          { slug: "salem", name: "Salem", lat: 11.66, lng: 78.14 },
          { slug: "bengaluru", name: "Bengaluru", lat: 12.97, lng: 77.59 },
          { slug: "coimbatore", name: "Coimbatore", lat: 11.01, lng: 76.95 },
          { slug: "madurai", name: "Madurai", lat: 9.92, lng: 78.11 },
          { slug: "delhi", name: "Delhi", lat: 28.61, lng: 77.2 },
        ];
        let nearest = hubs[0];
        let bestDist = Infinity;
        for (const h of hubs) {
          const d = Math.hypot(h.lat - lat, h.lng - lng);
          if (d < bestDist) {
            bestDist = d;
            nearest = h;
          }
        }
        setOrigin(nearest.slug);
        pushToast({
          title: `Location matched to ${nearest.name}`,
          description: "Using explicit browser geolocation permission.",
          variant: "success",
        });
      },
      () => {
        pushToast({
          title: "Location permission denied",
          description: "Please select your starting city manually.",
          variant: "warning",
        });
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin || !destination) {
      setValidationError("Please choose both starting location and destination.");
      return;
    }
    if (origin === destination) {
      setValidationError("Starting location and destination must be different.");
      return;
    }
    setValidationError("");

    const nextRecent = [
      { origin, destination },
      ...recentSearches.filter((r) => !(r.origin === origin && r.destination === destination)),
    ].slice(0, 4);
    setRecentSearches(nextRecent);
    try {
      localStorage.setItem("bv_recent_searches", JSON.stringify(nextRecent));
    } catch {
      // ignore
    }

    const values: SearchFormValues = {
      origin,
      destination,
      departureDate,
      returnDate: tripType === "round_trip" ? returnDate : "",
      adults,
      childrenCount,
      budget,
      mode,
      tripType,
      preference,
    };

    if (onSearchSubmit) {
      onSearchSubmit(values);
      return;
    }

    const params = new URLSearchParams({
      from: origin,
      to: destination,
      date: departureDate,
      adults: String(adults),
      children: String(childrenCount),
      mode,
      pref: preference,
    });
    if (budget) params.set("budget", budget);
    if (tripType === "round_trip" && returnDate) params.set("return", returnDate);
    router.push(`/compare?${params.toString()}`);
  };

  return (
    <GlassPanel className={compact ? "p-4" : "p-5 sm:p-6 shadow-aurora-md"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Transport Mode Tabs + Trip Type */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Transport modes">
            {MODE_TABS.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(tab.id)}
                  className={`min-h-[38px] px-3 rounded-sm text-xs font-medium transition-all ${
                    active
                      ? "bg-aurora-primary text-aurora-text-primary shadow-aurora-sm"
                      : "bg-aurora-bg-input/80 text-aurora-text-secondary hover:text-aurora-text-primary border border-aurora-border-default"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex rounded-md bg-aurora-bg-input p-1 border border-aurora-border-default">
            <button
              type="button"
              onClick={() => setTripType("one_way")}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium ${
                tripType === "one_way"
                  ? "bg-aurora-bg-elevated text-aurora-accent-cyan"
                  : "text-aurora-text-muted"
              }`}
            >
              One-way
            </button>
            <button
              type="button"
              onClick={() => setTripType("round_trip")}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium ${
                tripType === "round_trip"
                  ? "bg-aurora-bg-elevated text-aurora-accent-cyan"
                  : "text-aurora-text-muted"
              }`}
            >
              Round-trip
            </button>
          </div>
        </div>

        {/* Location + Dates + Passengers + Budget */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <LocationAutocomplete
              label={t("search_from")}
              valueSlug={origin}
              onSelect={(loc: LocationOption) => setOrigin(loc.slug)}
              rightAction={
                <button
                  type="button"
                  title="Use current location"
                  aria-label="Use current location"
                  onClick={handleDetectLocation}
                  className="p-2 rounded-sm text-aurora-text-muted hover:text-aurora-accent-cyan"
                >
                  <LocateFixed className="h-4 w-4" />
                </button>
              }
            />
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap starting location and destination"
              className="min-h-[44px] min-w-[44px] rounded-md bg-aurora-bg-elevated border border-aurora-border-default hover:border-aurora-border-active flex items-center justify-center text-aurora-accent-cyan transition-transform active:rotate-180"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="md:col-span-3">
            <LocationAutocomplete
              label={t("search_to")}
              valueSlug={destination}
              onSelect={(loc: LocationOption) => setDestination(loc.slug)}
            />
          </div>

          <div className="md:col-span-2">
            <InputField
              label={t("search_departure")}
              type="date"
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
            />
          </div>

          {tripType === "round_trip" ? (
            <div className="md:col-span-3">
              <InputField
                label={t("search_return")}
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            </div>
          ) : (
            <div className="md:col-span-3">
              <PassengerSelector
                adults={adults}
                childrenCount={childrenCount}
                onChange={(a, c) => {
                  setAdults(a);
                  setChildrenCount(c);
                }}
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3 items-end">
          {tripType === "round_trip" && (
            <div className="md:col-span-3">
              <PassengerSelector
                adults={adults}
                childrenCount={childrenCount}
                onChange={(a, c) => {
                  setAdults(a);
                  setChildrenCount(c);
                }}
              />
            </div>
          )}
          <div className={tripType === "round_trip" ? "md:col-span-3" : "md:col-span-4"}>
            <InputField
              label={t("search_budget")}
              type="number"
              min={0}
              placeholder="e.g. 3000"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </div>
          <div className={tripType === "round_trip" ? "md:col-span-3" : "md:col-span-4"}>
            <SelectDropdown
              label="AI Priority"
              value={preference}
              onChange={setPreference}
              options={[
                { value: "balanced", label: "Balanced Overall (AI Default)" },
                { value: "cheapest", label: "Cheapest Journey First" },
                { value: "fastest", label: "Fastest Arrival First" },
                { value: "comfort", label: "Maximum Convenience" },
              ]}
            />
          </div>
          <div className={tripType === "round_trip" ? "md:col-span-3" : "md:col-span-4"}>
            <Button
              type="submit"
              size="lg"
              className="w-full"
              leftIcon={<Search className="h-4 w-4" />}
            >
              {t("search_cta")}
            </Button>
          </div>
        </div>

        {validationError && (
          <p role="alert" className="text-xs text-aurora-status-error font-medium">
            {validationError}
          </p>
        )}

        {/* Popular & Recent quick pills */}
        {!compact && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-aurora-text-muted">
            <span className="inline-flex items-center gap-1 text-aurora-accent-cyan font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              Popular (Demo):
            </span>
            {POPULAR_ROUTES.map((r) => (
              <button
                key={`${r.origin}-${r.dest}`}
                type="button"
                onClick={() => {
                  setOrigin(r.origin);
                  setDestination(r.dest);
                }}
                className="px-2.5 py-1 rounded-sm bg-aurora-bg-input border border-aurora-border-default hover:border-aurora-border-active text-aurora-text-secondary hover:text-aurora-text-primary transition-colors"
              >
                {r.originName} → {r.destName}
              </button>
            ))}
            {recentSearches.slice(0, 2).map((r) => (
              <button
                key={`recent-${r.origin}-${r.destination}`}
                type="button"
                onClick={() => {
                  setOrigin(r.origin);
                  setDestination(r.destination);
                }}
                className="px-2.5 py-1 rounded-sm bg-aurora-accent-violet/15 border border-aurora-accent-violet/30 text-aurora-accent-purpleGlow capitalize"
              >
                Recent: {r.origin} → {r.destination}
              </button>
            ))}
          </div>
        )}
      </form>
    </GlassPanel>
  );
}
