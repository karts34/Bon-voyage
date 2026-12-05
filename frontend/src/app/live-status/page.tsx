"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Card, DataStatusBadge } from "@/components/ui/Surface";
import { ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";

interface ProviderReport {
  provider_code: string;
  provider_name: string;
  category: string;
  status: string;
  configured: boolean;
  message: string;
  last_checked: string;
}

export default function LiveStatusPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["live-status"],
    queryFn: () =>
      apiRequest<{
        overall_status: string;
        last_updated: string;
        notice: string;
        providers: ProviderReport[];
      }>("/live/status"),
  });

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="info">Module 06 · Live Travel Intelligence</Badge>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
              Real-Time Provider Integration Status
            </h1>
            <p className="text-sm text-aurora-text-secondary mt-1">
              {data?.notice || "Transparent connection status for railway, bus, airline, metro, weather, and traffic feeds."}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            loading={isFetching}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => refetch()}
          >
            Refresh Status
          </Button>
        </div>

        {isLoading && <SkeletonCard />}
        {isError && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

        {data && (
          <>
            <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Activity className="h-5 w-5 text-aurora-accent-cyan" />
                <span className="font-semibold text-sm">
                  Overall Feed Status: {data.overall_status}
                </span>
              </div>
              <span className="text-xs text-aurora-text-muted tabular-nums">
                Last checked: {new Date(data.last_updated).toLocaleString("en-IN")}
              </span>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.providers.map((p) => (
                <Card key={p.provider_code} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading font-bold text-base">{p.provider_name}</h2>
                    {p.configured ? (
                      <DataStatusBadge status={p.status} />
                    ) : (
                      <Badge tone="warning">Non-Live Status</Badge>
                    )}
                  </div>
                  <div className="text-xs text-aurora-text-muted uppercase tracking-wider">
                    Category: {p.category}
                  </div>
                  <p className="text-xs text-aurora-text-secondary leading-relaxed">
                    {p.configured
                      ? p.message
                      : "Connect an authorized provider to enable live travel updates."}
                  </p>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
