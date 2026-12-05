"use client";

import React from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { JourneySearchPanel } from "@/components/transport/JourneySearchPanel";
import { Badge } from "@/components/ui/Surface";

export default function SearchPage() {
  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div>
          <Badge tone="info">Module 01 · Smart Journey Search</Badge>
          <h1 className="font-heading font-bold text-3xl mt-2">
            Plan Your Next Journey
          </h1>
          <p className="text-sm text-aurora-text-secondary mt-1">
            Search once across rail, intercity bus, flight, metro, taxi, car, and two-wheeler options.
          </p>
        </div>
        <JourneySearchPanel />
      </div>
    </AppShell>
  );
}
