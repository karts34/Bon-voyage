import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/layouts/AppShell";
import { Badge, Card } from "@/components/ui/Surface";

export default function HelpPage() {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <Badge tone="info">Help & Support</Badge>
        <h1 className="font-heading font-bold text-3xl">How Can We Help?</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5 space-y-2">
            <h2 className="font-heading font-bold text-lg">Searching & Comparing</h2>
            <p className="text-sm text-aurora-text-secondary">
              Guest travelers can search and compare routes without an account. Sign in to save
              trips, routes, favourites, and AI conversation history.
            </p>
            <Link href="/compare" className="text-xs text-aurora-text-link hover:underline">
              Open Transport Comparison →
            </Link>
          </Card>
          <Card className="p-5 space-y-2">
            <h2 className="font-heading font-bold text-lg">External Booking Redirects</h2>
            <p className="text-sm text-aurora-text-secondary">
              BON VOYAGE prepares your journey summary and redirects you to authorized railway,
              bus, airline, or accommodation portals to complete booking securely.
            </p>
            <Link href="/live-status" className="text-xs text-aurora-text-link hover:underline">
              Check Provider Integration Status →
            </Link>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
