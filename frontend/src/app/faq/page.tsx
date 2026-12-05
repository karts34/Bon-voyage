import React from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { Badge, Card } from "@/components/ui/Surface";

const FAQS = [
  {
    q: "Does BON VOYAGE issue railway, bus, or flight tickets directly?",
    a: "No. BON VOYAGE analyzes options and redirects you to authorized booking providers with a transparent summary before you leave the platform.",
  },
  {
    q: "Are the fares shown live guaranteed prices?",
    a: "When live partner APIs are not connected, fares are clearly labelled as Demonstration Data or Estimated Data. Always verify final pricing on the provider's checkout page.",
  },
  {
    q: "How does the AI recommendation engine rank journeys?",
    a: "It uses a deterministic weighted formula (default: 40% cost, 30% duration, 20% convenience, 10% transfers) that filters out unavailable options first, and you can adjust priorities.",
  },
  {
    q: "Which languages are supported?",
    a: "BON VOYAGE currently supports English, Tamil (தமிழ்), and Hindi (हिन्दी), with currency and date localization.",
  },
];

export default function FaqPage() {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <Badge tone="info">Frequently Asked Questions</Badge>
        <h1 className="font-heading font-bold text-3xl">FAQ</h1>
        <div className="space-y-4">
          {FAQS.map((item) => (
            <Card key={item.q} className="p-5 space-y-2">
              <h2 className="font-heading font-bold text-base text-aurora-text-primary">{item.q}</h2>
              <p className="text-sm text-aurora-text-secondary leading-relaxed">{item.a}</p>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
