import React from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { Card } from "@/components/ui/Surface";

export default function PrivacyPage() {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-heading font-bold text-3xl">Privacy Policy</h1>
        <Card className="p-6 space-y-4 text-sm text-aurora-text-secondary leading-relaxed">
          <p>
            BON VOYAGE follows data minimization principles. Guest journey searches do not require
            registration. Authenticated accounts store only profile preferences, saved trips, and
            itineraries you explicitly save.
          </p>
          <p>
            Browser geolocation is requested only when you explicitly click the current-location
            control and is never tracked continuously in the background.
          </p>
          <p>
            You may export your account data or permanently delete your account at any time from
            Account & Security Settings.
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
