import React from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { Card } from "@/components/ui/Surface";

export default function TermsPage() {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-heading font-bold text-3xl">Terms & Conditions</h1>
        <Card className="p-6 space-y-4 text-sm text-aurora-text-secondary leading-relaxed">
          <p>
            BON VOYAGE provides multimodal travel planning, price comparison, and AI-assisted
            recommendations. Unless explicitly marked as Live Verified, fares, schedules, and
            attraction entry fees are illustrative estimates for planning purposes.
          </p>
          <p>
            Bookings are completed directly on external authorized provider websites under their
            respective terms, cancellation policies, and payment security.
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
