"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Surface";
import { EmptyState, PermissionDeniedState } from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function SavedRoutesPage() {
  const { user } = useApp();
  const { data } = useQuery({
    queryKey: ["saved-routes"],
    queryFn: () =>
      apiRequest<{ trips: { id: string; title: string; estimated_total_inr: number }[] }>(
        "/trips?status_filter=saved"
      ),
    enabled: !!user,
  });

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <h1 className="font-heading font-bold text-2xl">Saved Routes</h1>
        {!user ? (
          <PermissionDeniedState message="Sign in to view your saved multimodal routes." />
        ) : !data?.trips?.length ? (
          <EmptyState
            title="No saved routes yet"
            description="Save any multimodal combination from the Route Planner."
            actionLabel="Open Route Planner"
            actionHref="/route-planner"
          />
        ) : (
          <div className="space-y-3">
            {data.trips.map((r) => (
              <Card key={r.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm">{r.title}</div>
                  <div className="text-xs text-aurora-accent-cyan tabular-nums">
                    {formatINR(r.estimated_total_inr)}
                  </div>
                </div>
                <Link href={`/my-trips/${r.id}`}>
                  <Button size="sm" variant="secondary">Inspect</Button>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
