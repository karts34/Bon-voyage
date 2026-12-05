"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, GitBranch } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { RouteMap, RouteOption } from "@/components/maps/RouteMap";
import { Button } from "@/components/ui/Button";
import { Badge, Breadcrumbs, Card, DataStatusBadge } from "@/components/ui/Surface";
import { ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatDuration, formatINR } from "@/lib/api";

export default function RouteDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["route-detail", id],
    queryFn: () => apiRequest<RouteOption>(`/routes/${id}`),
  });

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <Breadcrumbs
          items={[
            { label: "Route Planner", href: "/route-planner" },
            { label: data?.title || "Route Details" },
          ]}
        />

        {isLoading && <SkeletonCard />}
        {isError && <ErrorState message={(error as Error).message} />}

        {data && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5 p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <DataStatusBadge status={data.data_status} />
                  <h1 className="font-heading font-bold text-xl mt-2">{data.title}</h1>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-aurora-accent-cyan tabular-nums">
                    {formatINR(data.estimated_total_cost_inr)}
                  </div>
                  <div className="text-xs text-aurora-text-muted tabular-nums">
                    {formatDuration(data.total_duration_mins)} · {data.distance_km} km
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-aurora-status-success">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {data.feasibility_verified
                    ? "Transfer windows validated"
                    : "Review transfer buffer"}
                </span>
                <span className="text-aurora-text-muted inline-flex items-center gap-1">
                  <GitBranch className="h-3.5 w-3.5" /> {data.transfers_count} transfer(s)
                </span>
              </div>

              <ol className="space-y-4 border-l-2 border-aurora-border-active pl-4 ml-2">
                {data.segments.map((seg) => (
                  <li key={seg.sequence_order} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Badge tone="info" className="uppercase">{seg.mode_code}</Badge>
                      <span className="text-xs text-aurora-accent-cyan font-bold tabular-nums inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {formatDuration(seg.duration_mins)} · {formatINR(seg.estimated_cost_inr)}
                      </span>
                    </div>
                    <p className="text-sm font-medium">
                      {seg.from_label} → {seg.to_label}
                    </p>
                  </li>
                ))}
              </ol>

              <Link href="/route-planner" className="block pt-2">
                <Button variant="secondary" className="w-full">
                  Explore All Multimodal Alternatives
                </Button>
              </Link>
            </Card>

            <div className="lg:col-span-7 min-h-[420px]">
              <RouteMap routes={[data]} selectedRouteId={data.id} />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
