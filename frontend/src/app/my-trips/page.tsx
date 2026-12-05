"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { SearchBar } from "@/components/ui/Input";
import { Badge, Card, Tabs } from "@/components/ui/Surface";
import {
  EmptyState,
  PermissionDeniedState,
  SkeletonCard,
} from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

interface TripItem {
  id: string;
  title: string;
  origin_slug: string;
  destination_slug: string;
  departure_date: string;
  passengers: number;
  status: string;
  estimated_total_inr: number;
  selected_mode: string;
}

export default function MyTripsPage() {
  const { user, pushToast } = useApp();
  const qc = useQueryClient();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["trips", tab],
    queryFn: () =>
      apiRequest<{ trips: TripItem[] }>(`/trips?status_filter=${tab}`),
    enabled: !!user,
  });

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/trips/${id}`, { method: "DELETE" });
      qc.invalidateQueries({ queryKey: ["trips"] });
      pushToast({ title: "Trip removed", variant: "info" });
    } catch (err) {
      pushToast({ title: "Delete failed", description: (err as Error).message, variant: "error" });
    }
  };

  const trips = (data?.trips || []).filter((t) =>
    t.title.toLowerCase().includes(query.toLowerCase()) ||
    t.destination_slug.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="info">My Trips</Badge>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
              Saved & Planned Journeys
            </h1>
          </div>
          <Link href="/search">
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
              Plan New Trip
            </Button>
          </Link>
        </div>

        {!user ? (
          <PermissionDeniedState message="Sign in to view, edit, and manage your saved trips." />
        ) : (
          <>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <Tabs
                activeId={tab}
                onChange={setTab}
                items={[
                  { id: "all", label: "All" },
                  { id: "upcoming", label: "Upcoming" },
                  { id: "completed", label: "Completed" },
                  { id: "cancelled", label: "Cancelled" },
                  { id: "saved", label: "Saved" },
                ]}
              />
              <div className="w-full md:w-72">
                <SearchBar value={query} onChange={setQuery} placeholder="Filter trips..." />
              </div>
            </div>

            {isLoading && <SkeletonCard />}

            {!isLoading && trips.length === 0 && (
              <EmptyState
                title="No trips in this category"
                description="Search routes and save any transport or multimodal plan to track it here."
                actionLabel="Compare Routes"
                actionHref="/compare?from=salem&to=chennai"
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {trips.map((t) => (
                <Card key={t.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge tone={t.status === "upcoming" ? "success" : "neutral"} className="capitalize">
                        {t.status}
                      </Badge>
                      <span className="text-lg font-bold text-aurora-accent-cyan tabular-nums">
                        {formatINR(t.estimated_total_inr)}
                      </span>
                    </div>
                    <h2 className="font-heading font-bold text-lg">{t.title}</h2>
                    <p className="text-xs text-aurora-text-secondary capitalize">
                      {t.origin_slug} → {t.destination_slug} · {t.departure_date} · {t.passengers} pax
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-aurora-border-default">
                    <Link href={`/my-trips/${t.id}`}>
                      <Button size="sm" variant="secondary">View & Edit</Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => handleDelete(t.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
