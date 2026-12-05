"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { SelectDropdown } from "@/components/ui/Input";
import { Breadcrumbs, Card } from "@/components/ui/Surface";
import { PermissionDeniedState } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

const MODES = ["train", "bus", "flight", "metro", "taxi", "car", "bike"];

export default function TravelPreferencesPage() {
  const { user, pushToast } = useApp();
  const [favModes, setFavModes] = useState<string[]>(["train", "bus"]);
  const [style, setStyle] = useState("balanced");

  useEffect(() => {
    if (!user) return;
    apiRequest<{ favourite_modes: string[]; travel_style: string }>("/profile")
      .then((p) => {
        if (p.favourite_modes) setFavModes(p.favourite_modes);
        if (p.travel_style) setStyle(p.travel_style);
      })
      .catch(() => undefined);
  }, [user]);

  if (!user) {
    return <AppShell><div className="p-6 py-16"><PermissionDeniedState /></div></AppShell>;
  }

  const toggleMode = (m: string) => {
    setFavModes((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const savePrefs = async () => {
    try {
      await apiRequest("/profile", {
        method: "PATCH",
        body: JSON.stringify({ favourite_modes: favModes, travel_style: style }),
      });
      pushToast({ title: "Travel preferences saved", variant: "success" });
    } catch (err) {
      pushToast({ title: "Error", description: (err as Error).message, variant: "error" });
    }
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl space-y-6">
        <Breadcrumbs items={[{ label: "Profile", href: "/profile" }, { label: "Travel Preferences" }]} />
        <Card className="p-6 space-y-5">
          <h1 className="font-heading font-bold text-2xl">Travel Preferences</h1>
          <div>
            <div className="text-xs font-medium text-aurora-text-secondary mb-2">Favourite Modes</div>
            <div className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMode(m)}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium capitalize border ${
                    favModes.includes(m)
                      ? "bg-aurora-primary text-aurora-text-primary border-aurora-border-active"
                      : "bg-aurora-bg-input border-aurora-border-default text-aurora-text-secondary"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <SelectDropdown
            label="Default Recommendation Priority"
            value={style}
            onChange={setStyle}
            options={[
              { value: "balanced", label: "Balanced Overall (40% Cost / 30% Time)" },
              { value: "budget", label: "Cheapest Journey Priority" },
              { value: "fast", label: "Fastest Arrival Priority" },
              { value: "comfort", label: "Convenience & Fewer Transfers" },
            ]}
          />
          <Button onClick={savePrefs}>Save Preferences</Button>
        </Card>
      </div>
    </AppShell>
  );
}
