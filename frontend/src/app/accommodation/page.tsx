"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Check, ExternalLink, MapPin, Scale } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { RangeSlider, SelectDropdown } from "@/components/ui/Input";
import { Badge, Card, DataStatusBadge, GlassPanel } from "@/components/ui/Surface";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";

interface StayItem {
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

function AccommodationContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [destination, setDestination] = useState(params.get("destination") || "chennai");
  const [tier, setTier] = useState("all");
  const [maxPrice, setMaxPrice] = useState(8000);
  const [checkIn, setCheckIn] = useState("2026-12-20");
  const [checkOut, setCheckOut] = useState("2026-12-22");
  const [guests, setGuests] = useState("2");
  const [rooms, setRooms] = useState("1");
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["stays", destination, tier, maxPrice],
    queryFn: () =>
      apiRequest<{ notice: string; accommodations: StayItem[] }>(
        `/accommodation/search?destination=${destination}&tier=${tier}&max_price_inr=${maxPrice}`
      ),
  });

  const stays = data?.accommodations || [];

  const goBookStay = (stay: StayItem) => {
    const q = new URLSearchParams({
      providerCode: "hotel_partner",
      providerName: stay.provider_name,
      summary: `${stay.name} (${checkIn} to ${checkOut})`,
      price: String(stay.estimated_price_per_night_inr),
      url: stay.booking_redirect_url,
      status: stay.data_status,
    });
    router.push(`/booking-summary?${q.toString()}`);
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 space-y-6">
        <div>
          <Badge tone="info">Module 10 · Accommodation Discovery</Badge>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
            Find Stays Near Attractions & Transit
          </h1>
          <p className="text-xs text-aurora-text-secondary mt-1">
            {data?.notice || "Demonstration stay estimates; live room inventory requires partner integration."}
          </p>
        </div>

        <Card className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4 items-end">
          <SelectDropdown
            label="Destination"
            value={destination}
            onChange={setDestination}
            options={[
              { value: "chennai", label: "Chennai" },
              { value: "ooty", label: "Ooty" },
              { value: "kodaikanal", label: "Kodaikanal" },
              { value: "bengaluru", label: "Bengaluru" },
              { value: "mysuru", label: "Mysuru" },
              { value: "goa", label: "Goa" },
              { value: "kerala", label: "Kerala" },
              { value: "delhi", label: "Delhi" },
              { value: "salem", label: "Salem" },
              { value: "madurai", label: "Madurai" },
              { value: "coimbatore", label: "Coimbatore" },
            ]}
          />
          <SelectDropdown
            label="Stay Tier"
            value={tier}
            onChange={setTier}
            options={[
              { value: "all", label: "All Tiers" },
              { value: "budget", label: "Budget" },
              { value: "mid_range", label: "Mid-Range" },
              { value: "luxury", label: "Luxury" },
            ]}
          />
          <div>
            <label className="text-xs font-medium text-aurora-text-secondary block mb-1.5">Check-in</label>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full min-h-[44px] bg-aurora-bg-input border border-aurora-border-default rounded-md px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-aurora-text-secondary block mb-1.5">Check-out</label>
            <input
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full min-h-[44px] bg-aurora-bg-input border border-aurora-border-default rounded-md px-3 text-sm"
            />
          </div>
          <SelectDropdown
            label="Guests"
            value={guests}
            onChange={setGuests}
            options={[
              { value: "1", label: "1 Guest" },
              { value: "2", label: "2 Guests" },
              { value: "4", label: "4 Guests" },
              { value: "6", label: "6 Guests" },
            ]}
          />
          <SelectDropdown
            label="Rooms"
            value={rooms}
            onChange={setRooms}
            options={[
              { value: "1", label: "1 Room" },
              { value: "2", label: "2 Rooms" },
              { value: "3", label: "3 Rooms" },
            ]}
          />
          <RangeSlider
            label="Max Nightly Rate"
            min={800}
            max={8000}
            step={200}
            value={maxPrice}
            valueLabel={formatINR(maxPrice)}
            onChange={setMaxPrice}
          />
        </Card>

        {isLoading && <SkeletonCard />}
        {isError && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}
        {!isLoading && stays.length === 0 && (
          <EmptyState
            title="No stays match your budget filter"
            description="Try increasing the nightly price limit or selecting all tiers."
            actionLabel="Show All Tiers"
            onAction={() => {
              setTier("all");
              setMaxPrice(8000);
            }}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {stays.map((stay) => (
            <Card key={stay.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative h-44 bg-aurora-bg-secondary">
                  <Image
                    src={stay.image_path}
                    alt={stay.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    <DataStatusBadge status={stay.data_status} />
                  </div>
                </div>
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-aurora-text-muted">
                    <span>{stay.accommodation_type}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-aurora-accent-cyan" />
                      {stay.distance_to_center_km} km from center
                    </span>
                  </div>
                  <h2 className="font-heading font-bold text-lg">{stay.name}</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {stay.amenities.map((a) => (
                      <Badge key={a} tone="neutral">{a}</Badge>
                    ))}
                  </div>
                  <p className="text-[11px] text-aurora-text-muted">{stay.rating_note}</p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-aurora-border-default flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-aurora-text-muted block">Est. / Night</span>
                  <span className="text-lg font-bold text-aurora-accent-cyan tabular-nums">
                    {formatINR(stay.estimated_price_per_night_inr)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant={compareIds.includes(stay.id) ? "cyan" : "ghost"}
                    leftIcon={compareIds.includes(stay.id) ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                    onClick={() =>
                      setCompareIds((prev) =>
                        prev.includes(stay.id) ? prev.filter((x) => x !== stay.id) : prev.slice(-2).concat(stay.id)
                      )
                    }
                  >
                    Compare
                  </Button>
                  <Link href={`/accommodation/${stay.id}`}>
                    <Button size="sm" variant="secondary">Details</Button>
                  </Link>
                  <Button size="sm" onClick={() => goBookStay(stay)} rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                    Book
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {compareIds.length >= 2 && (
          <GlassPanel className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm">Comparing {compareIds.length} Stays ({guests} Guest(s), {rooms} Room(s))</h3>
              <Button size="sm" variant="ghost" onClick={() => setCompareIds([])}>Clear</Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {stays.filter((s) => compareIds.includes(s.id)).map((s) => (
                <div key={s.id} className="p-3 rounded-md bg-aurora-bg-secondary border border-aurora-border-default">
                  <div className="font-bold">{s.name}</div>
                  <div className="text-aurora-accent-cyan font-bold tabular-nums mt-1">
                    {formatINR(s.estimated_price_per_night_inr * Number(rooms))}/night ({rooms} rm)
                  </div>
                  <div className="text-aurora-text-muted mt-0.5">{s.distance_to_center_km} km from center</div>
                </div>
              ))}
            </div>
          </GlassPanel>
        )}
      </div>
    </AppShell>
  );
}

export default function AccommodationPage() {
  return (
    <Suspense fallback={<div className="p-8"><SkeletonCard /></div>}>
      <AccommodationContent />
    </Suspense>
  );
}
