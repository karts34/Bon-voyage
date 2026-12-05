"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Breadcrumbs, Card } from "@/components/ui/Surface";
import { PermissionDeniedState } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function NotificationSettingsPage() {
  const { user, pushToast } = useApp();
  const [priceAlerts, setPriceAlerts] = useState(true);
  const [disruptions, setDisruptions] = useState(true);
  const [reminders, setReminders] = useState(true);

  useEffect(() => {
    if (!user) return;
    apiRequest<{
      notify_price_alerts: boolean;
      notify_disruptions: boolean;
      notify_trip_reminders: boolean;
    }>("/profile")
      .then((p) => {
        setPriceAlerts(p.notify_price_alerts);
        setDisruptions(p.notify_disruptions);
        setReminders(p.notify_trip_reminders);
      })
      .catch(() => undefined);
  }, [user]);

  if (!user) {
    return <AppShell><div className="p-6 py-16"><PermissionDeniedState /></div></AppShell>;
  }

  const save = async () => {
    await apiRequest("/profile", {
      method: "PATCH",
      body: JSON.stringify({
        notify_price_alerts: priceAlerts,
        notify_disruptions: disruptions,
        notify_trip_reminders: reminders,
      }),
    });
    pushToast({ title: "Notification preferences updated", variant: "success" });
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl space-y-6">
        <Breadcrumbs items={[{ label: "Profile", href: "/profile" }, { label: "Notification Settings" }]} />
        <Card className="p-6 space-y-4">
          <h1 className="font-heading font-bold text-2xl">Notification Settings</h1>
          <label className="flex items-center justify-between p-3 rounded-md bg-aurora-bg-secondary cursor-pointer">
            <span className="text-sm">Fare & Budget Alerts</span>
            <input type="checkbox" checked={priceAlerts} onChange={(e) => setPriceAlerts(e.target.checked)} className="h-4 w-4 accent-[#4169FF]" />
          </label>
          <label className="flex items-center justify-between p-3 rounded-md bg-aurora-bg-secondary cursor-pointer">
            <span className="text-sm">Route Disruption Notices</span>
            <input type="checkbox" checked={disruptions} onChange={(e) => setDisruptions(e.target.checked)} className="h-4 w-4 accent-[#4169FF]" />
          </label>
          <label className="flex items-center justify-between p-3 rounded-md bg-aurora-bg-secondary cursor-pointer">
            <span className="text-sm">Trip Departure Reminders</span>
            <input type="checkbox" checked={reminders} onChange={(e) => setReminders(e.target.checked)} className="h-4 w-4 accent-[#4169FF]" />
          </label>
          <Button onClick={save}>Save Settings</Button>
        </Card>
      </div>
    </AppShell>
  );
}
