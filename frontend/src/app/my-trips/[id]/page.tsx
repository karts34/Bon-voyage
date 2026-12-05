"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { InputField, SelectDropdown } from "@/components/ui/Input";
import { Breadcrumbs, Card } from "@/components/ui/Surface";
import { ErrorState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { pushToast } = useApp();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["trip", id],
    queryFn: () =>
      apiRequest<{
        id: string;
        title: string;
        origin_slug: string;
        destination_slug: string;
        departure_date: string;
        status: string;
        estimated_total_inr: number;
        notes: string;
      }>(`/trips/${id}`),
  });

  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("upcoming");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (data) {
      setTitle(data.title);
      setStatus(data.status);
      setNotes(data.notes || "");
    }
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest(`/trips/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ title, status, notes }),
      });
      pushToast({ title: "Trip updated", variant: "success" });
      router.push("/my-trips");
    } catch (err) {
      pushToast({ title: "Update failed", description: (err as Error).message, variant: "error" });
    }
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl space-y-6">
        <Breadcrumbs items={[{ label: "My Trips", href: "/my-trips" }, { label: "Trip Details" }]} />
        {isLoading && <SkeletonCard />}
        {isError && <ErrorState message={(error as Error).message} />}
        {data && (
          <Card className="p-6 space-y-5">
            <h1 className="font-heading font-bold text-2xl">Edit Trip</h1>
            <form onSubmit={handleSave} className="space-y-4">
              <InputField label="Trip Title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <SelectDropdown
                label="Trip Status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: "upcoming", label: "Upcoming" },
                  { value: "completed", label: "Completed" },
                  { value: "cancelled", label: "Cancelled" },
                  { value: "saved", label: "Saved" },
                ]}
              />
              <InputField label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
              <Button type="submit">Save Changes</Button>
            </form>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
