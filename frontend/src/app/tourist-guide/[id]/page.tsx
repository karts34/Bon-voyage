"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Accessibility, Clock, MapPin, Plus, Train } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Breadcrumbs, Card, DataStatusBadge } from "@/components/ui/Surface";
import { ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";

interface AttractionDetail {
  id: string;
  destination_slug: string;
  destination_title: string;
  name: string;
  category: string;
  description: string;
  entry_fee_inr: number | null;
  entry_fee_note: string;
  opening_hours_note: string;
  suggested_duration_mins: number;
  distance_from_center_km: number;
  accessibility_note: string;
  nearby_transport: string;
  image_path?: string;
  data_status: string;
  source_name: string;
}

export default function AttractionDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["attraction-detail", id],
    queryFn: () => apiRequest<AttractionDetail>(`/attractions/${id}`),
  });

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <Breadcrumbs
          items={[
            { label: "Tourist Guide", href: "/tourist-guide" },
            { label: data?.name || "Attraction Details" },
          ]}
        />

        {isLoading && <SkeletonCard />}
        {isError && <ErrorState message={(error as Error).message} />}

        {data && (
          <Card elevated className="overflow-hidden">
            {data.image_path && (
              <div className="relative h-64 w-full bg-aurora-bg-secondary">
                <Image
                  src={data.image_path}
                  alt={data.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 800px"
                  className="object-cover"
                />
                <div className="absolute top-4 left-4 flex gap-2">
                  <Badge tone="violet">{data.category}</Badge>
                  <DataStatusBadge status={data.data_status} />
                </div>
              </div>
            )}
            <div className="p-6 space-y-5">
              <div>
                <span className="text-xs text-aurora-accent-cyan font-semibold">
                  {data.destination_title}
                </span>
                <h1 className="font-heading font-bold text-2xl sm:text-3xl mt-1">
                  {data.name}
                </h1>
                <p className="text-sm text-aurora-text-secondary mt-2 leading-relaxed">
                  {data.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-aurora-bg-secondary p-4 rounded-md border border-aurora-border-default text-xs">
                <div className="flex items-start gap-2">
                  <Clock className="h-4 w-4 text-aurora-accent-cyan shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-aurora-text-primary">Visit Duration & Hours</div>
                    <div className="text-aurora-text-secondary">
                      Suggested: {data.suggested_duration_mins} mins · {data.opening_hours_note}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-aurora-accent-cyan shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-aurora-text-primary">Entry Fee & Distance</div>
                    <div className="text-aurora-text-secondary">
                      {data.entry_fee_inr !== null ? `~${formatINR(data.entry_fee_inr)}` : data.entry_fee_note} · {data.distance_from_center_km} km from center
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Train className="h-4 w-4 text-aurora-accent-cyan shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-aurora-text-primary">Nearby Transit</div>
                    <div className="text-aurora-text-secondary">{data.nearby_transport}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Accessibility className="h-4 w-4 text-aurora-accent-cyan shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-aurora-text-primary">Accessibility</div>
                    <div className="text-aurora-text-secondary">{data.accessibility_note}</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link href={`/itinerary?destination=${data.destination_slug}`}>
                  <Button leftIcon={<Plus className="h-4 w-4" />}>
                    Add to {data.destination_title} Itinerary
                  </Button>
                </Link>
                <Link href={`/tourist-guide?destination=${data.destination_slug}`}>
                  <Button variant="secondary">Back to Destination Guide</Button>
                </Link>
              </div>
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
