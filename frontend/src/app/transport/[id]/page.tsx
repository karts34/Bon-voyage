"use client";

import React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, Clock, ExternalLink, MapPin } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Breadcrumbs, Card, DataStatusBadge } from "@/components/ui/Surface";
import { ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatDuration, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

interface JourneyDetail {
  id: string;
  mode_code: string;
  provider_code: string;
  provider_name: string;
  service_name: string;
  origin_slug: string;
  destination_slug: string;
  departure_time: string;
  arrival_time: string;
  duration_mins: number;
  distance_km: number;
  price_min_inr: number;
  price_max_inr: number;
  transfers_count: number;
  availability_status: string;
  highlight_tag: string;
  booking_url: string;
  data_status: string;
  source_name: string;
  last_updated?: string;
}

export default function TransportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, pushToast } = useApp();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["transport-detail", id],
    queryFn: () => apiRequest<JourneyDetail>(`/journeys/${id}`),
  });

  const handleSave = async () => {
    if (!data) return;
    if (!user) {
      pushToast({ title: "Sign in to save trips", variant: "info" });
      router.push("/login");
      return;
    }
    const estPrice =
      data.price_max_inr > 0
        ? Math.round((data.price_min_inr + data.price_max_inr) / 2)
        : 0;
    await apiRequest("/trips", {
      method: "POST",
      body: JSON.stringify({
        title: `${data.origin_slug} → ${data.destination_slug} (${data.mode_code})`,
        origin_slug: data.origin_slug,
        destination_slug: data.destination_slug,
        departure_date: "2026-12-20",
        passengers: 1,
        estimated_total_inr: estPrice,
        selected_mode: data.mode_code,
        notes: data.service_name,
      }),
    });
    pushToast({ title: "Saved to My Trips", variant: "success" });
  };

  const handleBook = () => {
    if (!data) return;
    const estPrice =
      data.price_max_inr > 0
        ? Math.round((data.price_min_inr + data.price_max_inr) / 2)
        : 0;
    const q = new URLSearchParams({
      providerCode: data.provider_code || "southern_railway",
      providerName: data.provider_name,
      summary: `${data.service_name} (${data.origin_slug} → ${data.destination_slug})`,
      price: String(estPrice),
      url: data.booking_url || "https://www.irctc.co.in",
      status: data.data_status,
    });
    router.push(`/booking-summary?${q.toString()}`);
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <Breadcrumbs
          items={[
            { label: "Compare", href: "/compare" },
            { label: data?.service_name || "Transport Details" },
          ]}
        />

        {isLoading && <SkeletonCard />}
        {isError && (
          <ErrorState
            title="Could not load transport option"
            message={(error as Error)?.message || "Record unavailable."}
          />
        )}

        {data && (
          <Card elevated className="p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="info" className="uppercase">{data.mode_code}</Badge>
                  <Badge tone="violet">{data.highlight_tag}</Badge>
                  <DataStatusBadge status={data.data_status} />
                </div>
                <h1 className="font-heading font-bold text-2xl sm:text-3xl">
                  {data.service_name}
                </h1>
                <p className="text-sm text-aurora-text-secondary">
                  Provider: {data.provider_name} · Source: {data.source_name}
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-aurora-accent-cyan tabular-nums">
                  {data.price_max_inr > 0
                    ? `${formatINR(data.price_min_inr)} – ${formatINR(data.price_max_inr)}`
                    : "Varies"}
                </div>
                <div className="text-xs text-aurora-text-muted mt-1 inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {formatDuration(data.duration_mins)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-aurora-bg-secondary p-4 rounded-md border border-aurora-border-default text-sm">
              <div>
                <span className="text-xs text-aurora-text-muted block">Route</span>
                <span className="font-semibold capitalize">
                  {data.origin_slug} → {data.destination_slug}
                </span>
              </div>
              <div>
                <span className="text-xs text-aurora-text-muted block">Schedule</span>
                <span className="font-semibold tabular-nums">
                  {data.departure_time} – {data.arrival_time}
                </span>
              </div>
              <div>
                <span className="text-xs text-aurora-text-muted block">Distance</span>
                <span className="font-semibold tabular-nums">{data.distance_km} km</span>
              </div>
              <div>
                <span className="text-xs text-aurora-text-muted block">Transfers</span>
                <span className="font-semibold tabular-nums">{data.transfers_count}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-aurora-text-secondary">
              <MapPin className="h-4 w-4 text-aurora-accent-cyan" />
              <span>Availability: {data.availability_status}</span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-aurora-border-default">
              <Button onClick={handleBook} rightIcon={<ExternalLink className="h-4 w-4" />}>
                Proceed to Booking Summary
              </Button>
              <Button variant="secondary" leftIcon={<Bookmark className="h-4 w-4" />} onClick={handleSave}>
                Save to My Trips
              </Button>
              <Link href={`/compare?from=${data.origin_slug}&to=${data.destination_slug}`}>
                <Button variant="ghost">Back to Comparison</Button>
              </Link>
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
