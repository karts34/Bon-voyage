"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Clock, GitBranch } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { RouteMap, RouteOption } from "@/components/maps/RouteMap";
import { Button } from "@/components/ui/Button";
import { LocationAutocomplete } from "@/components/ui/Input";
import { Badge, Card, DataStatusBadge, Tabs } from "@/components/ui/Surface";
import { ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatDuration, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

function RoutePlannerContent() {
  const params = useSearchParams();
  const { user, pushToast } = useApp();

  const [origin, setOrigin] = useState(params.get("from") || "salem");
  const [destination, setDestination] = useState(params.get("to") || "chennai");
  const [selectedRouteId, setSelectedRouteId] = useState<string | undefined>(undefined);
  const [mobileView, setMobileView] = useState("options");
  const [routeFilter, setRouteFilter] = useState("multimodal");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["route-plan", origin, destination],
    queryFn: () =>
      apiRequest<{ notice: string; routes: RouteOption[] }>("/routes/plan", {
        method: "POST",
        body: JSON.stringify({ origin_slug: origin, destination_slug: destination }),
      }),
    enabled: origin !== destination,
  });

  const allRoutes = data?.routes || [];
  const routes =
    routeFilter === "direct"
      ? allRoutes.filter((r) => !r.is_multimodal || r.transfers_count === 0)
      : allRoutes.filter((r) => r.is_multimodal || r.transfers_count > 0);
  const displayRoutes = routes.length > 0 ? routes : allRoutes;
  const activeRoute = displayRoutes.find((r) => r.id === selectedRouteId) || displayRoutes[0];

  const handleSaveRoute = async () => {
    if (!activeRoute) return;
    if (!user) {
      pushToast({
        title: "Saved locally in browser",
        description: "Sign in to sync saved routes to your account.",
        variant: "info",
      });
      localStorage.setItem("bv_saved_route", JSON.stringify(activeRoute));
      return;
    }
    try {
      await apiRequest("/trips", {
        method: "POST",
        body: JSON.stringify({
          title: activeRoute.title,
          origin_slug: origin,
          destination_slug: destination,
          departure_date: "2026-12-20",
          passengers: 1,
          status: "saved",
          estimated_total_inr: activeRoute.estimated_total_cost_inr,
          selected_mode: activeRoute.segments[0]?.mode_code || "train",
          notes: `Multimodal route (${activeRoute.transfers_count} transfers)`,
        }),
      });
      pushToast({ title: "Route saved to your account", variant: "success" });
    } catch (err) {
      pushToast({ title: "Save failed", description: (err as Error).message, variant: "error" });
    }
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge tone="violet">Module 04 · Multimodal Route Planner</Badge>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
              Multimodal Route Planner
            </h1>
            <p className="text-xs text-aurora-text-secondary mt-1">
              Plan door-to-door journeys with multiple transport combinations.{" "}
              {data?.notice || ""}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-[420px]">
            <LocationAutocomplete
              label="From"
              valueSlug={origin}
              onSelect={(l) => setOrigin(l.slug)}
            />
            <LocationAutocomplete
              label="To"
              valueSlug={destination}
              onSelect={(l) => setDestination(l.slug)}
            />
          </div>
        </div>

        {origin === destination && (
          <ErrorState message="Choose two different cities to compute multimodal connections." />
        )}

        {isLoading && <SkeletonCard />}
        {isError && (
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        )}

        {!isLoading && allRoutes.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs
                activeId={routeFilter}
                onChange={setRouteFilter}
                items={[
                  { id: "multimodal", label: "Multimodal Routes" },
                  { id: "direct", label: "Direct Routes" },
                ]}
              />
              <div className="lg:hidden">
                <Tabs
                  activeId={mobileView}
                  onChange={setMobileView}
                  items={[
                    { id: "options", label: "Route Options" },
                    { id: "map", label: "Map" },
                    { id: "timeline", label: "Timeline" },
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Route Options + Segment Timeline */}
              <div
                className={`lg:col-span-5 space-y-4 ${
                  mobileView === "map" ? "hidden lg:block" : ""
                }`}
              >
                <div className={mobileView === "timeline" ? "hidden lg:block space-y-3" : "space-y-3"}>
                  {displayRoutes.map((route) => {
                    const active = activeRoute?.id === route.id;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => setSelectedRouteId(route.id)}
                        className={`w-full text-left rounded-lg p-4 border transition-all ${
                          active
                            ? "bg-aurora-bg-elevated border-aurora-border-active shadow-aurora-md"
                            : "bg-aurora-bg-card border-aurora-border-default hover:border-aurora-border-hover"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h2 className="font-heading font-bold text-base text-aurora-text-primary">
                              {route.title}
                            </h2>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-aurora-text-muted">
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3.5 w-3.5" />
                                {formatDuration(route.total_duration_mins)}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <GitBranch className="h-3.5 w-3.5" />
                                {route.transfers_count} transfer(s)
                              </span>
                              <span>{route.distance_km} km</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-aurora-accent-cyan tabular-nums">
                              {formatINR(route.estimated_total_cost_inr)}
                            </div>
                            <DataStatusBadge status={route.data_status} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Timeline for Selected Route */}
                {activeRoute && (
                  <Card className={`p-5 space-y-4 ${mobileView === "options" ? "hidden lg:block" : ""}`}>
                    <div className="flex items-center justify-between">
                      <h3 className="font-heading font-bold text-base">Journey Timeline</h3>
                      <span className="inline-flex items-center gap-1 text-xs text-aurora-status-success">
                        {activeRoute.feasibility_verified ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" /> Transfers Validated
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-4 w-4 text-aurora-status-warning" /> Check Buffer
                          </>
                        )}
                      </span>
                    </div>

                    <ol className="space-y-4 border-l-2 border-aurora-border-active pl-4 ml-2">
                      {activeRoute.segments.map((seg) => (
                        <li key={seg.sequence_order} className="relative space-y-1">
                          <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full bg-aurora-accent-cyan border-2 border-aurora-bg-main" />
                          <div className="flex items-center justify-between">
                            <Badge tone="info" className="uppercase">{seg.mode_code}</Badge>
                            <span className="text-xs font-bold text-aurora-accent-cyan tabular-nums">
                              {formatINR(seg.estimated_cost_inr)} · {formatDuration(seg.duration_mins)}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-aurora-text-primary">
                            {seg.from_label} → {seg.to_label}
                          </p>
                          {seg.transfer_wait_mins ? (
                            <p className="text-xs text-aurora-text-muted">
                              Transfer buffer: {seg.transfer_wait_mins} mins
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ol>

                    <Button onClick={handleSaveRoute} className="w-full" size="sm">
                      Save Selected Multimodal Route
                    </Button>
                  </Card>
                )}
              </div>

              {/* Right: Interactive Dark Map */}
              <div
                className={`lg:col-span-7 min-h-[460px] ${
                  mobileView !== "map" ? "hidden lg:block" : ""
                }`}
              >
                <RouteMap
                  routes={displayRoutes}
                  selectedRouteId={activeRoute?.id}
                  onSelectRoute={setSelectedRouteId}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function RoutePlannerPage() {
  return (
    <Suspense fallback={<div className="p-8"><SkeletonCard /></div>}>
      <RoutePlannerContent />
    </Suspense>
  );
}
