"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Clock, Heart, MapPin, Plus, Utensils } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { SelectDropdown } from "@/components/ui/Input";
import { Badge, Card, DataStatusBadge, Tabs } from "@/components/ui/Surface";
import { ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

interface Attraction {
  id: string;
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
  image_path: string;
  data_status: string;
}

interface DestinationDetail {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  best_season: string;
  avg_daily_budget_inr: number;
  image_path: string;
  local_foods: string[];
  travel_tips: string[];
  data_status: string;
  attractions: Attraction[];
}

const CITY_OPTIONS = [
  { value: "chennai", label: "Chennai" },
  { value: "ooty", label: "Ooty" },
  { value: "kodaikanal", label: "Kodaikanal" },
  { value: "coimbatore", label: "Coimbatore" },
  { value: "madurai", label: "Madurai" },
  { value: "salem", label: "Salem" },
  { value: "mysuru", label: "Mysuru" },
  { value: "bengaluru", label: "Bengaluru" },
  { value: "goa", label: "Goa" },
  { value: "kerala", label: "Kerala (Kochi)" },
  { value: "delhi", label: "Delhi" },
];

function TouristGuideContent() {
  const params = useSearchParams();
  const { user, pushToast } = useApp();
  const [slug, setSlug] = useState(params.get("destination") || "chennai");
  const [category, setCategory] = useState("Attractions");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["destination-guide", slug],
    queryFn: () => apiRequest<DestinationDetail>(`/destinations/${slug}`),
  });

  const handleFavourite = async () => {
    if (!user) {
      pushToast({ title: "Sign in to save favourites", variant: "info" });
      return;
    }
    try {
      await apiRequest(`/favourites/${slug}`, { method: "POST" });
      pushToast({ title: `${data?.title || slug} added to Favourites`, variant: "success" });
    } catch (err) {
      pushToast({ title: "Could not save favourite", description: (err as Error).message, variant: "error" });
    }
  };

  const filteredAttractions = (data?.attractions || []).filter((a) => {
    if (category === "Attractions") return true;
    if (category === "Culture")
      return a.category === "Historical" || a.category === "Cultural";
    if (category === "Activities")
      return a.category === "Nature" || a.category === "Landmark";
    return true;
  });

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="info">Module 09 · AI Tourist Guide</Badge>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
              Destination Discovery
            </h1>
          </div>
          <div className="flex items-end gap-3 w-full sm:w-auto">
            <div className="w-56">
              <SelectDropdown
                label="Choose Destination"
                value={slug}
                onChange={setSlug}
                options={CITY_OPTIONS}
              />
            </div>
            <Button variant="secondary" size="md" leftIcon={<Heart className="h-4 w-4" />} onClick={handleFavourite}>
              Save
            </Button>
          </div>
        </div>

        {isLoading && <SkeletonCard />}
        {isError && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

        {data && (
          <>
            {/* Hero Banner */}
            <div className="relative rounded-2xl overflow-hidden border border-aurora-border-default h-64 sm:h-80">
              <Image
                src={data.image_path}
                alt={data.title}
                fill
                sizes="100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-aurora-bg-main via-aurora-bg-main/40 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="info">{data.category}</Badge>
                    <DataStatusBadge status={data.data_status} />
                  </div>
                  <h2 className="font-heading font-extrabold text-3xl text-aurora-text-primary">
                    {data.title}
                  </h2>
                  <p className="text-sm text-aurora-text-secondary max-w-2xl">{data.tagline}</p>
                </div>
                <div className="bg-aurora-bg-main/80 border border-aurora-border-default rounded-md px-4 py-2.5 text-right shrink-0">
                  <span className="text-[11px] text-aurora-text-muted block">Est. Daily Budget</span>
                  <span className="text-lg font-bold text-aurora-accent-cyan tabular-nums">
                    {formatINR(data.avg_daily_budget_inr)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-4">
                <Tabs
                  activeId={category}
                  onChange={setCategory}
                  items={[
                    { id: "Attractions", label: "Attractions" },
                    { id: "Food", label: "Food" },
                    { id: "Activities", label: "Activities" },
                    { id: "Culture", label: "Culture" },
                    { id: "Nearby Places", label: "Nearby Places" },
                  ]}
                />

                {category === "Food" && (
                  <Card className="p-5 space-y-3">
                    <h3 className="font-heading font-bold text-lg">Regional Food & Local Cuisine</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {data.local_foods.map((food) => (
                        <div key={food} className="p-3.5 rounded-md bg-aurora-bg-secondary border border-aurora-border-default text-sm">
                          {food}
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {category === "Nearby Places" && (
                  <Card className="p-5 space-y-3">
                    <h3 className="font-heading font-bold text-lg">Nearby Transit & Connections</h3>
                    <div className="space-y-2.5">
                      {data.attractions.map((a) => (
                        <div key={a.id} className="p-3.5 rounded-md bg-aurora-bg-secondary border border-aurora-border-default flex justify-between items-center text-xs">
                          <span className="font-semibold text-sm">{a.name}</span>
                          <span className="text-aurora-accent-cyan">{a.distance_from_center_km} km · {a.nearby_transport}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredAttractions.map((attr) => (
                    <Card key={attr.id} className="p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="violet">{attr.category}</Badge>
                          <DataStatusBadge status={attr.data_status} />
                        </div>
                        <h3 className="font-heading font-bold text-lg">{attr.name}</h3>
                        <p className="text-xs text-aurora-text-secondary leading-relaxed">
                          {attr.description}
                        </p>
                        <div className="space-y-1 text-xs text-aurora-text-muted pt-1">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-aurora-accent-cyan" />
                            <span>Suggested visit: {attr.suggested_duration_mins} mins</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-aurora-accent-cyan" />
                            <span>{attr.distance_from_center_km} km from center · {attr.nearby_transport}</span>
                          </div>
                          <div>Entry: {attr.entry_fee_inr !== null ? `~${formatINR(attr.entry_fee_inr)}` : attr.entry_fee_note}</div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-aurora-border-default">
                        <Link
                          href={`/tourist-guide/${attr.id}?destination=${slug}`}
                          className="text-xs font-medium text-aurora-text-link hover:underline"
                        >
                          View Details →
                        </Link>
                        <Link href={`/itinerary?destination=${slug}`}>
                          <Button size="sm" variant="secondary" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                            Add to Plan
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <aside className="lg:col-span-4 space-y-4">
                <Card className="p-5 space-y-3">
                  <h3 className="font-heading font-bold text-base flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-aurora-accent-cyan" />
                    Local Food Highlights
                  </h3>
                  <ul className="space-y-1.5 text-xs text-aurora-text-secondary list-disc pl-4">
                    {data.local_foods.map((food) => (
                      <li key={food}>{food}</li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-5 space-y-3">
                  <h3 className="font-heading font-bold text-base">Practical Travel Tips</h3>
                  <ul className="space-y-2 text-xs text-aurora-text-secondary list-disc pl-4">
                    <li>Best Season: {data.best_season}</li>
                    {data.travel_tips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                  <Link href={`/accommodation?destination=${slug}`} className="block pt-2">
                    <Button size="sm" className="w-full">Find Stays in {data.title}</Button>
                  </Link>
                </Card>
              </aside>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function TouristGuidePage() {
  return (
    <Suspense fallback={<div className="p-8"><SkeletonCard /></div>}>
      <TouristGuideContent />
    </Suspense>
  );
}
