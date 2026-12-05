"use client";

import React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Surface";
import { EmptyState, PermissionDeniedState } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function FavouritesPage() {
  const { user, pushToast } = useApp();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["favourites"],
    queryFn: () => apiRequest<{ favourites: string[] }>("/favourites"),
    enabled: !!user,
  });

  const removeFav = async (slug: string) => {
    await apiRequest(`/favourites/${slug}`, { method: "DELETE" });
    qc.invalidateQueries({ queryKey: ["favourites"] });
    pushToast({ title: "Removed from favourites", variant: "info" });
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <h1 className="font-heading font-bold text-2xl">Favourite Destinations</h1>
        {!user ? (
          <PermissionDeniedState message="Sign in to view your favourite destinations." />
        ) : !data?.favourites?.length ? (
          <EmptyState
            title="No favourite destinations yet"
            description="Browse our Tourist Guide and save places you'd love to visit."
            actionLabel="Explore Destinations"
            actionHref="/explore"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.favourites.map((slug) => (
              <Card key={slug} className="p-4 flex items-center justify-between">
                <Link href={`/tourist-guide?destination=${slug}`} className="font-heading font-bold text-lg capitalize hover:text-aurora-accent-cyan">
                  {slug}
                </Link>
                <Button size="sm" variant="ghost" onClick={() => removeFav(slug)} leftIcon={<Trash2 className="h-4 w-4" />}>
                  Remove
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
