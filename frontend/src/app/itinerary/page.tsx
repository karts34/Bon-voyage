"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Plus,
  Printer,
  Save,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { InputField, LocationAutocomplete, SelectDropdown } from "@/components/ui/Input";
import { Badge, Card, DataStatusBadge } from "@/components/ui/Surface";
import { SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatDuration, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

interface ActivityItem {
  sequence_order: number;
  slot: string;
  activity_type: string;
  title: string;
  description: string;
  duration_mins: number;
  estimated_cost_inr: number;
  location_label: string;
}

interface DayPlan {
  day_number: number;
  theme_title: string;
  estimated_daily_cost_inr: number;
  activities: ActivityItem[];
}

interface GeneratedItinerary {
  id?: string;
  title: string;
  origin_slug: string;
  destination_slug: string;
  days_count: number;
  budget_inr: number;
  estimated_total_inr: number;
  within_budget: boolean;
  data_notice: string;
  days: DayPlan[];
}

function ItineraryContent() {
  const params = useSearchParams();
  const { user, pushToast } = useApp();

  const [origin, setOrigin] = useState(params.get("from") || "salem");
  const [destination, setDestination] = useState(params.get("destination") || "chennai");
  const [daysCount, setDaysCount] = useState(3);
  const [budget, setBudget] = useState(10000);
  const [mode, setMode] = useState("train");
  const [plan, setPlan] = useState<GeneratedItinerary | null>(null);
  const [activeDay, setActiveDay] = useState(1);
  const [loading, setLoading] = useState(false);

  const { data: savedItineraries } = useQuery({
    queryKey: ["saved-itineraries"],
    queryFn: () =>
      apiRequest<{ itineraries: GeneratedItinerary[] }>("/itineraries"),
    enabled: !!user,
  });

  useEffect(() => {
    try {
      const cached = localStorage.getItem("bv_offline_itinerary");
      if (cached && !plan) {
        setPlan(JSON.parse(cached));
      }
    } catch {
      // ignore
    }
  }, [plan]);

  const generatePlan = async () => {
    if (origin === destination) {
      pushToast({ title: "Choose two different cities", variant: "warning" });
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<GeneratedItinerary>("/itineraries/generate", {
        method: "POST",
        body: JSON.stringify({
          origin_slug: origin,
          destination_slug: destination,
          days_count: daysCount,
          budget_inr: budget,
          preferred_mode: mode,
        }),
      });
      setPlan(res);
      setActiveDay(1);
      localStorage.setItem("bv_offline_itinerary", JSON.stringify(res));
    } catch (err) {
      pushToast({ title: "Generation failed", description: (err as Error).message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  const recalcPlan = (nextDays: DayPlan[]) => {
    if (!plan) return;
    const updatedDays = nextDays.map((d) => ({
      ...d,
      estimated_daily_cost_inr: d.activities.reduce((sum, a) => sum + a.estimated_cost_inr, 0),
    }));
    const total = updatedDays.reduce((sum, d) => sum + d.estimated_daily_cost_inr, 0);
    const nextPlan = {
      ...plan,
      days: updatedDays,
      estimated_total_inr: total,
      within_budget: total <= plan.budget_inr,
    };
    setPlan(nextPlan);
    localStorage.setItem("bv_offline_itinerary", JSON.stringify(nextPlan));
  };

  const moveActivity = (dayNum: number, idx: number, dir: -1 | 1) => {
    if (!plan) return;
    const nextDays = plan.days.map((d) => {
      if (d.day_number !== dayNum) return d;
      const arr = [...d.activities];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return d;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...d, activities: arr };
    });
    recalcPlan(nextDays);
  };

  const removeActivity = (dayNum: number, idx: number) => {
    if (!plan) return;
    const nextDays = plan.days.map((d) =>
      d.day_number === dayNum
        ? { ...d, activities: d.activities.filter((_, i) => i !== idx) }
        : d
    );
    recalcPlan(nextDays);
  };

  const addCustomStop = (dayNum: number) => {
    if (!plan) return;
    const nextDays = plan.days.map((d) => {
      if (d.day_number !== dayNum) return d;
      return {
        ...d,
        activities: [
          ...d.activities,
          {
            sequence_order: d.activities.length + 1,
            slot: "Evening",
            activity_type: "attraction",
            title: "Custom Local Stop / Cafe",
            description: "Added manually by traveler.",
            duration_mins: 60,
            estimated_cost_inr: 250,
            location_label: destination,
          },
        ],
      };
    });
    recalcPlan(nextDays);
  };

  const saveToAccount = async () => {
    if (!plan) return;
    if (!user) {
      localStorage.setItem("bv_offline_itinerary", JSON.stringify(plan));
      pushToast({
        title: "Saved for offline viewing",
        description: "Sign in to sync this itinerary to your cloud account.",
        variant: "info",
      });
      return;
    }
    try {
      const saved = await apiRequest<GeneratedItinerary>("/itineraries", {
        method: "POST",
        body: JSON.stringify(plan),
      });
      setPlan(saved);
      pushToast({ title: "Itinerary saved to your account", variant: "success" });
    } catch (err) {
      pushToast({ title: "Save failed", description: (err as Error).message, variant: "error" });
    }
  };

  const sharePlan = () => {
    if (!plan) return;
    const summary = `${plan.title}\nEstimated Total: ${formatINR(plan.estimated_total_inr)}\n` +
      plan.days.map((d) => `Day ${d.day_number}: ${d.theme_title} (${formatINR(d.estimated_daily_cost_inr)})`).join("\n");
    navigator.clipboard?.writeText(summary);
    pushToast({ title: "Itinerary summary copied to clipboard", variant: "success" });
  };

  const exportPlan = () => {
    if (!plan) return;
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${plan.origin_slug}-to-${plan.destination_slug}-itinerary.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: "Itinerary exported", variant: "success" });
  };

  const currentDayObj = plan?.days.find((d) => d.day_number === activeDay);

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge tone="info">Module 11 · AI Itinerary Generator</Badge>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
              Personalized Travel Itinerary Planner
            </h1>
            <p className="text-sm text-aurora-text-secondary mt-1">
              Generate, reorder, customize, print, and cache day-by-day travel plans offline.
            </p>
          </div>
          {plan && (
            <div className="flex flex-wrap gap-2 print:hidden">
              <Button size="sm" variant="secondary" leftIcon={<Save className="h-4 w-4" />} onClick={saveToAccount}>
                Save Plan
              </Button>
              <Button size="sm" variant="ghost" leftIcon={<Share2 className="h-4 w-4" />} onClick={sharePlan}>
                Share
              </Button>
              <Button size="sm" variant="ghost" leftIcon={<Download className="h-4 w-4" />} onClick={exportPlan}>
                Export
              </Button>
              <Button size="sm" variant="ghost" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
                Print
              </Button>
            </div>
          )}
        </div>

        <Card className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end print:hidden">
          <LocationAutocomplete label="From" valueSlug={origin} onSelect={(l) => setOrigin(l.slug)} />
          <LocationAutocomplete label="To" valueSlug={destination} onSelect={(l) => setDestination(l.slug)} />
          <InputField
            label="Days"
            type="number"
            min={1}
            max={10}
            value={daysCount}
            onChange={(e) => setDaysCount(Math.max(1, Math.min(10, Number(e.target.value))))}
          />
          <InputField
            label="Budget (INR)"
            type="number"
            min={500}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
          />
          <SelectDropdown
            label="Transport"
            value={mode}
            onChange={setMode}
            options={[
              { value: "train", label: "Train" },
              { value: "bus", label: "Bus" },
              { value: "car", label: "Car / Taxi" },
              { value: "flight", label: "Flight" },
            ]}
          />
          <Button onClick={generatePlan} loading={loading} leftIcon={<Sparkles className="h-4 w-4" />}>
            Generate
          </Button>
        </Card>

        {savedItineraries?.itineraries && savedItineraries.itineraries.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <span className="text-xs text-aurora-text-muted">Saved Cloud Plans:</span>
            {savedItineraries.itineraries.map((it) => (
              <Link
                key={it.id}
                href={`/itinerary/${it.id}`}
                className="px-3 py-1.5 rounded-sm bg-aurora-bg-card border border-aurora-border-default hover:border-aurora-border-active text-xs font-medium"
              >
                {it.title}
              </Link>
            ))}
          </div>
        )}

        {plan && (
          <div className="space-y-5">
            <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-heading font-bold text-xl">{plan.title}</h2>
                  <DataStatusBadge status="ESTIMATED" />
                </div>
                <p className="text-xs text-aurora-text-muted mt-1">{plan.data_notice}</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-aurora-text-muted block">Complete Trip Estimate</span>
                <span className="text-2xl font-bold text-aurora-accent-cyan tabular-nums">
                  {formatINR(plan.estimated_total_inr)}
                </span>
              </div>
            </Card>

            {/* Day Selector */}
            <div className="flex flex-wrap gap-2">
              {plan.days.map((d) => (
                <button
                  key={d.day_number}
                  type="button"
                  onClick={() => setActiveDay(d.day_number)}
                  className={`px-4 min-h-[42px] rounded-md text-sm font-medium border transition-all ${
                    activeDay === d.day_number
                      ? "bg-aurora-primary text-aurora-text-primary border-aurora-border-active"
                      : "bg-aurora-bg-card border-aurora-border-default text-aurora-text-secondary"
                  }`}
                >
                  Day {d.day_number} · {formatINR(d.estimated_daily_cost_inr)}
                </button>
              ))}
            </div>

            {currentDayObj && (
              <Card className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading font-bold text-lg">
                    Day {currentDayObj.day_number}: {currentDayObj.theme_title}
                  </h3>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => addCustomStop(currentDayObj.day_number)}
                  >
                    Add Stop
                  </Button>
                </div>

                <div className="space-y-3">
                  {currentDayObj.activities.map((act, idx) => (
                    <div
                      key={`${act.title}-${idx}`}
                      className="p-4 rounded-md bg-aurora-bg-secondary border border-aurora-border-default flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge tone="info">{act.slot}</Badge>
                          <Badge tone="violet">{act.activity_type}</Badge>
                          <span className="text-xs text-aurora-text-muted tabular-nums">
                            {formatDuration(act.duration_mins)}
                          </span>
                        </div>
                        <h4 className="font-semibold text-sm text-aurora-text-primary">{act.title}</h4>
                        <p className="text-xs text-aurora-text-secondary">{act.description}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-bold text-aurora-accent-cyan tabular-nums mr-2">
                          {formatINR(act.estimated_cost_inr)}
                        </span>
                        <button
                          type="button"
                          aria-label="Move activity up"
                          onClick={() => moveActivity(currentDayObj.day_number, idx, -1)}
                          className="p-2 rounded-sm bg-aurora-bg-card border border-aurora-border-default"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move activity down"
                          onClick={() => moveActivity(currentDayObj.day_number, idx, 1)}
                          className="p-2 rounded-sm bg-aurora-bg-card border border-aurora-border-default"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Remove activity"
                          onClick={() => removeActivity(currentDayObj.day_number, idx)}
                          className="p-2 rounded-sm bg-aurora-status-error/15 text-aurora-status-error"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function ItineraryPage() {
  return (
    <Suspense fallback={<div className="p-8"><SkeletonCard /></div>}>
      <ItineraryContent />
    </Suspense>
  );
}
