"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { SearchBar } from "@/components/ui/Input";
import { Badge, Card, DataStatusBadge, Tabs } from "@/components/ui/Surface";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";

interface DestinationItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  best_season: string;
  avg_daily_budget_inr: number;
  image_path: string;
  data_status: string;
  attractions_count: number;
}

export default function ExplorePage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["destinations", category, search],
    queryFn: () =>
      apiRequest<{ destinations: DestinationItem[] }>(
        `/destinations?category=${encodeURIComponent(category)}&q=${encodeURIComponent(search)}`
      ),
  });

  const destinations = data?.destinations || [];

  return (
    <AppShell>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge tone="info">Explore India</Badge>
            <h1 className="font-heading font-bold text-3xl mt-2">
              Discover Destinations
            </h1>
            <p className="text-sm text-aurora-text-secondary mt-1">
              Curated destination guides with estimated daily budgets, seasonal tips, and nearby transit.
            </p>
          </div>
          <div className="w-full md:w-80">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search Chennai, Ooty, Goa..."
            />
          </div>
        </div>

        <Tabs
          activeId={category}
          onChange={setCategory}
          items={[
            { id: "all", label: "All" },
            { id: "Hill", label: "Hill Stations" },
            { id: "Heritage", label: "Heritage" },
            { id: "Coastal", label: "Coastal" },
            { id: "Beach", label: "Beaches" },
            { id: "Backwaters", label: "Backwaters" },
            { id: "Tech", label: "Metro & Tech" },
          ]}
        />

        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {isError && (
          <ErrorState
            message={(error as Error)?.message || "Could not load destinations."}
            onRetry={() => refetch()}
          />
        )}

        {!isLoading && !isError && destinations.length === 0 && (
          <EmptyState
            title="No matching destinations"
            description="Try clearing your search filter or exploring all categories."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch("");
              setCategory("all");
            }}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {destinations.map((dest) => (
            <Card key={dest.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative h-48 w-full bg-aurora-bg-secondary">
                  <Image
                    src={dest.image_path}
                    alt={dest.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    <DataStatusBadge status={dest.data_status} />
                  </div>
                </div>
                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-aurora-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-aurora-accent-cyan" />
                      {dest.category}
                    </span>
                    <span>Best: {dest.best_season}</span>
                  </div>
                  <h2 className="font-heading font-bold text-xl text-aurora-text-primary">
                    {dest.title}
                  </h2>
                  <p className="text-xs text-aurora-text-secondary line-clamp-2">
                    {dest.description}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-aurora-border-default flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-aurora-text-muted block">Est. Daily Budget</span>
                  <span className="text-base font-bold text-aurora-accent-cyan tabular-nums">
                    {formatINR(dest.avg_daily_budget_inr)}
                  </span>
                </div>
                <Link
                  href={`/tourist-guide?destination=${dest.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-aurora-text-link hover:underline"
                >
                  Open Guide <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
