"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Card, DataStatusBadge } from "@/components/ui/Surface";
import { SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

function BookingSummaryContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { pushToast } = useApp();

  const providerCode = params.get("providerCode") || "southern_railway";
  const providerName = params.get("providerName") || "Indian Railways / IRCTC";
  const summary = params.get("summary") || "Salem → Chennai Express (Illustrative)";
  const price = Number(params.get("price") || 290);
  const url = params.get("url") || "https://www.irctc.co.in";
  const status = params.get("status") || "DEMONSTRATION";

  const [loading, setLoading] = useState(false);

  const handleProceed = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        reference_id: string;
        redirect_url: string;
        destination_website: string;
      }>("/bookings/redirect", {
        method: "POST",
        body: JSON.stringify({
          provider_code: providerCode,
          journey_summary: summary,
          estimated_price_inr: price,
          target_url: url,
        }),
      });
      const nextParams = new URLSearchParams({
        ref: res.reference_id,
        site: res.destination_website,
        url: res.redirect_url,
        provider: providerName,
      });
      router.push(`/booking-redirect?${nextParams.toString()}`);
    } catch (err) {
      pushToast({ title: "Redirect Error", description: (err as Error).message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto space-y-6">
        <Badge tone="info">Module 07 · Authorized Booking Handoff</Badge>
        <Card elevated className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="font-heading font-bold text-2xl">Booking Summary</h1>
            <DataStatusBadge status={status} />
          </div>

          <div className="space-y-3 bg-aurora-bg-secondary p-4 rounded-md border border-aurora-border-default text-sm">
            <div className="flex justify-between">
              <span className="text-aurora-text-muted">Selected Journey</span>
              <span className="font-semibold text-right">{summary}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-aurora-text-muted">Booking Provider</span>
              <span className="font-semibold">{providerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-aurora-text-muted">Estimated / Reference Price</span>
              <span className="font-bold text-aurora-accent-cyan tabular-nums">
                {price > 0 ? formatINR(price) : "Varies on Provider"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-aurora-text-muted">Destination Website</span>
              <span className="text-aurora-text-link">{url}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-aurora-status-warning/10 border border-aurora-status-warning/30 flex items-start gap-2.5 text-xs text-aurora-text-secondary">
            <ShieldAlert className="h-4 w-4 text-aurora-status-warning shrink-0 mt-0.5" />
            <span>
              You will be redirected to the authorized provider&apos;s website to complete your
              booking. BON VOYAGE does not issue tickets or process payments directly.
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleProceed} loading={loading} rightIcon={<ExternalLink className="h-4 w-4" />}>
              Continue to Provider
            </Button>
            <Link href="/compare">
              <Button variant="secondary">Back to Comparison</Button>
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

export default function BookingSummaryPage() {
  return (
    <Suspense fallback={<div className="p-8"><SkeletonCard /></div>}>
      <BookingSummaryContent />
    </Suspense>
  );
}
