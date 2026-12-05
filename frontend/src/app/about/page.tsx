import React from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge, Card } from "@/components/ui/Surface";

export default function AboutPage() {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-4">
          <BrandLogo size="lg" showTagline href="" />
          <Badge tone="info">About BON VOYAGE</Badge>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl">
            All Transport. All Prices. One AI.
          </h1>
          <p className="text-base text-aurora-text-secondary leading-relaxed">
            BON VOYAGE is an AI-powered multimodal travel intelligence platform built for India
            first, designed to unify transport comparison, route planning, budget optimization,
            accommodation discovery, and curated tourist guidance in a single workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="p-6 space-y-2">
            <h2 className="font-heading font-bold text-lg">Honest Data Architecture</h2>
            <p className="text-sm text-aurora-text-secondary">
              Every transport fare, schedule, and attraction fee is explicitly labelled as Live
              Verified, Estimated, Demonstration, Stale, or Unavailable. We never fabricate live
              ticket confirmations or invented schedules.
            </p>
          </Card>
          <Card className="p-6 space-y-2">
            <h2 className="font-heading font-bold text-lg">Official Brand Identity</h2>
            <p className="text-sm text-aurora-text-secondary">
              The official BON VOYAGE illuminated globe and airplane emblem is stored in{" "}
              <code>public/brand/bon-voyage-logo.png</code> alongside derived compact icon{" "}
              <code>bon-voyage-icon.png</code> and <code>favicon.png</code>, preserving its
              original aspect ratio across the landing page, auth flows, splash screen, and footer.
            </p>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
