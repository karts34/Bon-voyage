import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { MaintenanceNotice, OfflineNotice } from "@/components/ui/SystemStates";

export default function OfflinePage() {
  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <OfflineNotice />
        <div className="flex gap-3">
          <Link href="/itinerary">
            <Button variant="primary">Open Cached Itineraries</Button>
          </Link>
          <Link href="/my-trips">
            <Button variant="secondary">My Trips</Button>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
