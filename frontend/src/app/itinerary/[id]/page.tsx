"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Printer, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Breadcrumbs, Card, DataStatusBadge } from "@/components/ui/Surface";
import { ErrorState, PermissionDeniedState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatDuration, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

interface ActivityItem {
  id?: string;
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
  id?: string;
  day_number: number;
  theme_title: string;
  estimated_daily_cost_inr: number;
  activities: ActivityItem[];
}

interface ItineraryDetail {
  id: string;
  title: string;
  origin_slug: string;
  destination_slug: string;
  days_count: number;
  budget_inr: number;
  estimated_total_inr: number;
  days: DayPlan[];
}

export default function ItineraryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, pushToast } = useApp();
  const [plan, setPlan] = useState<ItineraryDetail | null>(null);
  const [saving, setSaving] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["itinerary-detail", id],
    queryFn: () => apiRequest<ItineraryDetail>(`/itineraries/${id}`),
    enabled: !!user,
  });

  useEffect(() => {
    if (data) setPlan(data);
  }, [data]);

  const recalc = (nextDays: DayPlan[]) => {
    if (!plan) return;
    const updated = nextDays.map((d) => ({
      ...d,
      estimated_daily_cost_inr: d.activities.reduce((s, a) => s + a.estimated_cost_inr, 0),
    }));
    const total = updated.reduce((s, d) => s + d.estimated_daily_cost_inr, 0);
    setPlan({ ...plan, days: updated, estimated_total_inr: total });
  };

  const moveActivity = (dayNum: number, idx: number, dir: -1 | 1) => {
    if (!plan) return;
    recalc(
      plan.days.map((d) => {
        if (d.day_number !== dayNum) return d;
        const arr = [...d.activities];
        const t = idx + dir;
        if (t < 0 || t >= arr.length) return d;
        [arr[idx], arr[t]] = [arr[t], arr[idx]];
        return { ...d, activities: arr };
      })
    );
  };

  const removeActivity = (dayNum: number, idx: number) => {
    if (!plan) return;
    recalc(
      plan.days.map((d) =>
        d.day_number === dayNum
          ? { ...d, activities: d.activities.filter((_, i) => i !== idx) }
          : d
      )
    );
  };

  const addStop = (dayNum: number) => {
    if (!plan) return;
    recalc(
      plan.days.map((d) =>
        d.day_number === dayNum
          ? {
              ...d,
              activities: [
                ...d.activities,
                {
                  sequence_order: d.activities.length + 1,
                  slot: "Evening",
                  activity_type: "attraction",
                  title: "Custom Stop",
                  description: "Added from itinerary editor.",
                  duration_mins: 60,
                  estimated_cost_inr: 200,
                  location_label: plan.destination_slug,
                },
              ],
            }
          : d
      )
    );
  };

  const saveChanges = async () => {
    if (!plan) return;
    setSaving(true);
    try {
      const updated = await apiRequest<ItineraryDetail>(`/itineraries/${plan.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title: plan.title, days: plan.days }),
      });
      setPlan(updated);
      pushToast({ title: "Itinerary changes saved", variant: "success" });
    } catch (err) {
      pushToast({ title: "Save failed", description: (err as Error).message, variant: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <Breadcrumbs
          items={[
            { label: "Itinerary Planner", href: "/itinerary" },
            { label: plan?.title || "Saved Itinerary" },
          ]}
        />

        {!user && (
          <PermissionDeniedState message="Sign in to view and edit saved cloud itineraries." />
        )}
        {user && isLoading && <SkeletonCard />}
        {user && isError && <ErrorState message={(error as Error).message} />}

        {plan && (
          <div className="space-y-5">
            <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-heading font-bold text-2xl">{plan.title}</h1>
                  <DataStatusBadge status="ESTIMATED" />
                </div>
                <p className="text-xs text-aurora-text-muted mt-1 capitalize">
                  {plan.origin_slug} → {plan.destination_slug} · {plan.days_count} day(s)
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <span className="text-lg font-bold text-aurora-accent-cyan tabular-nums mr-2">
                  {formatINR(plan.estimated_total_inr)}
                </span>
                <Button size="sm" loading={saving} leftIcon={<Save className="h-4 w-4" />} onClick={saveChanges}>
                  Save Edits
                </Button>
                <Button size="sm" variant="ghost" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
                  Print
                </Button>
              </div>
            </Card>

            {plan.days.map((day) => (
              <Card key={day.day_number} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading font-bold text-base">
                    Day {day.day_number}: {day.theme_title}
                  </h2>
                  <Button size="sm" variant="secondary" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => addStop(day.day_number)}>
                    Add Stop
                  </Button>
                </div>
                <div className="space-y-2.5">
                  {day.activities.map((act, idx) => (
                    <div
                      key={`${act.title}-${idx}`}
                      className="p-3.5 rounded-md bg-aurora-bg-secondary border border-aurora-border-default flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge tone="info">{act.slot}</Badge>
                          <span className="font-semibold text-sm">{act.title}</span>
                        </div>
                        <p className="text-xs text-aurora-text-muted mt-1">
                          {formatDuration(act.duration_mins)} · {act.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 print:hidden">
                        <span className="text-sm font-bold text-aurora-accent-cyan tabular-nums mr-2">
                          {formatINR(act.estimated_cost_inr)}
                        </span>
                        <button type="button" aria-label="Move up" onClick={() => moveActivity(day.day_number, idx, -1)} className="p-2 rounded-sm bg-aurora-bg-card border border-aurora-border-default">
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" aria-label="Move down" onClick={() => moveActivity(day.day_number, idx, 1)} className="p-2 rounded-sm bg-aurora-bg-card border border-aurora-border-default">
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" aria-label="Delete" onClick={() => removeActivity(day.day_number, idx)} className="p-2 rounded-sm bg-aurora-status-error/15 text-aurora-status-error">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}

            <Link href="/itinerary" className="inline-block text-xs text-aurora-text-link hover:underline print:hidden">
              ← Back to AI Itinerary Generator
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}
