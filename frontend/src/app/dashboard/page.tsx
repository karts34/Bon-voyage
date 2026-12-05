"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bell, Briefcase, CalendarDays, Compass, Heart, Scale, Search, Sparkles, Wallet } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { JourneySearchPanel } from "@/components/transport/JourneySearchPanel";
import { Button } from "@/components/ui/Button";
import { Badge, Card, GlassPanel } from "@/components/ui/Surface";
import { PermissionDeniedState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function DashboardPage() {
  const { user, authLoading } = useApp();

  const { data: tripsData } = useQuery({
    queryKey: ["my-trips"],
    queryFn: () =>
      apiRequest<{
        trips: {
          id: string;
          title: string;
          departure_date: string;
          status: string;
          estimated_total_inr: number;
        }[];
      }>("/trips"),
    enabled: !!user,
  });

  const { data: favData } = useQuery({
    queryKey: ["my-favs"],
    queryFn: () => apiRequest<{ favourites: string[] }>("/favourites"),
    enabled: !!user,
  });

  const { data: recentData } = useQuery({
    queryKey: ["my-searches"],
    queryFn: () =>
      apiRequest<{
        searches: { id: string; origin_slug: string; destination_slug: string; departure_date: string }[];
      }>("/searches/recent"),
    enabled: !!user,
  });

  if (authLoading) {
    return (
      <AppShell showSidebar>
        <div className="p-6"><SkeletonCard /></div>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className="p-6 py-16">
          <PermissionDeniedState message="Please sign in to access your personal travel dashboard, saved trips, and preferences." />
        </div>
      </AppShell>
    );
  }

  const trips = tripsData?.trips || [];
  const favs = favData?.favourites || [];
  const searches = recentData?.searches || [];

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge tone="info">Personal Travel Dashboard</Badge>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl mt-2">
              Good Morning, {user.full_name}!
            </h1>
            <p className="text-sm text-aurora-text-secondary">
              Your upcoming trips, saved routes, recent searches, and budget insights in one place.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/notifications">
              <Button variant="secondary" size="sm" leftIcon={<Bell className="h-4 w-4" />}>
                Notifications
              </Button>
            </Link>
            <Link href="/ai-assistant">
              <Button size="sm" leftIcon={<Sparkles className="h-4 w-4" />}>
                Ask AI
              </Button>
            </Link>
          </div>
        </div>

        {/* Quick Action Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: "Search Journey", href: "/search", icon: Search },
            { label: "Compare Transport", href: "/compare", icon: Scale },
            { label: "AI Assistant", href: "/ai-assistant", icon: Sparkles },
            { label: "Budget Optimizer", href: "/budget-optimizer", icon: Wallet },
            { label: "Create Itinerary", href: "/itinerary", icon: CalendarDays },
          ].map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.href}
                href={qa.href}
                className="rounded-lg bg-aurora-bg-card border border-aurora-border-default hover:border-aurora-border-active p-3.5 flex items-center gap-2.5 text-xs font-semibold transition-colors"
              >
                <span className="h-8 w-8 rounded-sm bg-aurora-bg-elevated flex items-center justify-center text-aurora-accent-cyan shrink-0">
                  <Icon className="h-4 w-4" />
                </span>
                <span>{qa.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Quick Search */}
        <JourneySearchPanel compact />

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Upcoming Trips */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-base flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-aurora-accent-cyan" />
                My Trips ({trips.length})
              </h2>
              <Link href="/my-trips" className="text-xs text-aurora-text-link hover:underline">
                View all →
              </Link>
            </div>
            {trips.length === 0 ? (
              <p className="text-xs text-aurora-text-muted">No saved trips yet.</p>
            ) : (
              <div className="space-y-2.5">
                {trips.slice(0, 3).map((t) => (
                  <Link
                    key={t.id}
                    href={`/my-trips/${t.id}`}
                    className="block p-3 rounded-md bg-aurora-bg-secondary border border-aurora-border-default hover:border-aurora-border-active"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-sm truncate">{t.title}</span>
                      <span className="text-xs font-bold text-aurora-accent-cyan tabular-nums">
                        {formatINR(t.estimated_total_inr)}
                      </span>
                    </div>
                    <div className="text-xs text-aurora-text-muted mt-1 capitalize">
                      {t.status} · {t.departure_date}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Favourites & Recent Searches */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-base flex items-center gap-2">
                <Heart className="h-4 w-4 text-aurora-accent-cyan" />
                Favourites & Searches
              </h2>
              <Link href="/search-history" className="text-xs text-aurora-text-link hover:underline">
                History →
              </Link>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {favs.length === 0 ? (
                <span className="text-xs text-aurora-text-muted">No favourite destinations yet.</span>
              ) : (
                favs.map((slug) => (
                  <Link
                    key={slug}
                    href={`/tourist-guide?destination=${slug}`}
                    className="px-2.5 py-1 rounded-sm bg-aurora-bg-elevated border border-aurora-border-default text-xs capitalize"
                  >
                    {slug}
                  </Link>
                ))
              )}
            </div>
            <div className="pt-2 border-t border-aurora-border-default space-y-1.5">
              <div className="text-xs font-medium text-aurora-text-muted">Recent Searches</div>
              {searches.slice(0, 3).map((s) => (
                <Link
                  key={s.id}
                  href={`/compare?from=${s.origin_slug}&to=${s.destination_slug}`}
                  className="flex items-center justify-between text-xs py-1 text-aurora-text-secondary hover:text-aurora-accent-cyan capitalize"
                >
                  <span>{s.origin_slug} → {s.destination_slug}</span>
                  <span>{s.departure_date}</span>
                </Link>
              ))}
            </div>
          </Card>

          {/* AI Recommendation Panel */}
          <GlassPanel className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-aurora-accent-cyan">
                <Compass className="h-5 w-5" />
                <h2 className="font-heading font-bold text-base text-aurora-text-primary">
                  Smart Travel Insights
                </h2>
              </div>
              <p className="text-xs text-aurora-text-secondary leading-relaxed">
                Explore Salem → Chennai rail vs bus comparisons, optimize your 3-day budget, or
                build an offline-ready itinerary.
              </p>
            </div>
            <div className="space-y-2">
              <Link href="/budget-optimizer" className="block">
                <Button variant="secondary" size="sm" className="w-full" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Open Budget Optimizer
                </Button>
              </Link>
              <Link href="/itinerary" className="block">
                <Button size="sm" className="w-full">Generate AI Itinerary</Button>
              </Link>
            </div>
          </GlassPanel>
        </div>
      </div>
    </AppShell>
  );
}
