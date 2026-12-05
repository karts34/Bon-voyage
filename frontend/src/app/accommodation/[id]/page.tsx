"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, MapPin } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Breadcrumbs, Card, DataStatusBadge } from "@/components/ui/Surface";
import { ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";

interface StayDetail {
  id: string;
  location_slug: string;
  name: string;
  accommodation_type: string;
  tier: string;
  estimated_price_per_night_inr: number;
  distance_to_center_km: number;
  amenities: string[];
  provider_name: string;
  booking_redirect_url: string;
  image_path: string;
  rating_note: string;
  data_status: string;
}

export default function AccommodationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["stay-detail", id],
    queryFn: () => apiRequest<StayDetail>(`/accommodation/${id}`),
  });

  const handleBook = () => {
    if (!data) return;
    const q = new URLSearchParams({
      providerCode: "hotel_partner",
      providerName: data.provider_name,
      summary: `${data.name} (${data.location_slug})`,
      price: String(data.estimated_price_per_night_inr),
      url: data.booking_redirect_url,
      status: data.data_status,
    });
    router.push(`/booking-summary?${q.toString()}`);
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <Breadcrumbs
          items={[
            { label: "Accommodation", href: "/accommodation" },
            { label: data?.name || "Stay Details" },
          ]}
        />

        {isLoading && <SkeletonCard />}
        {isError && <ErrorState message={(error as Error).message} />}

        {data && (
          <Card elevated className="overflow-hidden">
            <div className="relative h-64 w-full bg-aurora-bg-secondary">
              <Image
                src={data.image_path}
                alt={data.name}
                fill
                sizes="(max-width: 768px) 100vw, 800px"
                className="object-cover"
              />
              <div className="absolute top-4 left-4 flex gap-2">
                <Badge tone="info">{data.accommodation_type}</Badge>
                <DataStatusBadge status={data.data_status} />
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-heading font-bold text-2xl sm:text-3xl">{data.name}</h1>
                  <p className="text-xs text-aurora-text-muted mt-1 inline-flex items-center gap-1 capitalize">
                    <MapPin className="h-3.5 w-3.5 text-aurora-accent-cyan" />
                    {data.location_slug} · {data.distance_to_center_km} km from center · {data.tier.replace("_", "-")}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-aurora-text-muted block">Est. Rate / Night</span>
                  <span className="text-2xl font-bold text-aurora-accent-cyan tabular-nums">
                    {formatINR(data.estimated_price_per_night_inr)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {data.amenities.map((a) => (
                  <Badge key={a} tone="neutral">{a}</Badge>
                ))}
              </div>

              <p className="text-xs text-aurora-text-secondary bg-aurora-bg-secondary p-3 rounded-md border border-aurora-border-default">
                {data.rating_note}
              </p>

              <div className="flex flex-wrap gap-3">
                <Button onClick={handleBook} rightIcon={<ExternalLink className="h-4 w-4" />}>
                  Proceed to Booking Handoff
                </Button>
                <Link href={`/accommodation?destination=${data.location_slug}`}>
                  <Button variant="secondary">Back to Stays</Button>
                </Link>
              </div>
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
