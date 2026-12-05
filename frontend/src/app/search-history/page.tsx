"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Surface";
import { EmptyState, PermissionDeniedState } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function SearchHistoryPage() {
  const { user } = useApp();
  const { data } = useQuery({
    queryKey: ["search-history"],
    queryFn: () =>
      apiRequest<{
        searches: { id: string; origin_slug: string; destination_slug: string; departure_date: string; passengers: number }[];
      }>("/searches/recent"),
    enabled: !!user,
  });

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <h1 className="font-heading font-bold text-2xl">Search History</h1>
        {!user ? (
          <PermissionDeniedState message="Sign in to view your synced journey search history." />
        ) : !data?.searches?.length ? (
          <EmptyState
            title="No search history yet"
            description="Your recent multi-transport comparisons will appear here."
            actionLabel="Search Journeys"
            actionHref="/search"
          />
        ) : (
          <div className="space-y-3">
            {data.searches.map((s) => (
              <Card key={s.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm capitalize">
                    {s.origin_slug} → {s.destination_slug}
                  </div>
                  <div className="text-xs text-aurora-text-muted">
                    {s.departure_date} · {s.passengers} passenger(s)
                  </div>
                </div>
                <Link href={`/compare?from=${s.origin_slug}&to=${s.destination_slug}&date=${s.departure_date}`}>
                  <Button size="sm" variant="secondary">Re-run</Button>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
