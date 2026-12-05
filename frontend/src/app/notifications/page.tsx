"use client";

import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Card } from "@/components/ui/Surface";
import { EmptyState, PermissionDeniedState } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function NotificationsPage() {
  const { user } = useApp();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () =>
      apiRequest<{
        notifications: { id: string; title: string; message: string; category: string; is_read: boolean; created_at: string }[];
      }>("/notifications"),
    enabled: !!user,
  });

  const markRead = async (id: string) => {
    await apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <div className="flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-aurora-accent-cyan" />
          <h1 className="font-heading font-bold text-2xl">Notifications & Reminders</h1>
        </div>

        {!user ? (
          <PermissionDeniedState message="Sign in to view your trip reminders and alerts." />
        ) : !data?.notifications?.length ? (
          <EmptyState title="All caught up" description="No new notifications right now." />
        ) : (
          <div className="space-y-3">
            {data.notifications.map((n) => (
              <Card key={n.id} className={`p-4 flex items-start justify-between gap-4 ${n.is_read ? "opacity-75" : ""}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge tone={n.is_read ? "neutral" : "info"}>{n.category}</Badge>
                    <h2 className="font-semibold text-sm">{n.title}</h2>
                  </div>
                  <p className="text-xs text-aurora-text-secondary">{n.message}</p>
                </div>
                {!n.is_read && (
                  <Button size="sm" variant="ghost" leftIcon={<Check className="h-3.5 w-3.5" />} onClick={() => markRead(n.id)}>
                    Read
                  </Button>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
