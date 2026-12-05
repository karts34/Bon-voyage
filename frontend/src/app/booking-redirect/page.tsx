"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Surface";
import { SkeletonCard } from "@/components/ui/SystemStates";

function RedirectContent() {
  const params = useSearchParams();
  const refId = params.get("ref") || "DEMO-REF";
  const site = params.get("site") || "www.irctc.co.in";
  const url = params.get("url") || "https://www.irctc.co.in";
  const provider = params.get("provider") || "Authorized Provider";

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 py-16">
        <Card elevated className="p-6 sm:p-8 text-center space-y-5">
          <h1 className="font-heading font-bold text-2xl">Ready to Leave BON VOYAGE</h1>
          <p className="text-sm text-aurora-text-secondary">
            Reference <code>{refId}</code> prepared for <strong>{provider}</strong> ({site}).
          </p>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-md bg-aurora-primary text-aurora-text-primary font-medium shadow-aurora-glow hover:brightness-110 w-full"
          >
            <span>Open {site} in New Tab</span>
            <ExternalLink className="h-4 w-4" />
          </a>
          <Link href="/dashboard" className="block">
            <Button variant="ghost" className="w-full">Return to Dashboard</Button>
          </Link>
        </Card>
      </div>
    </AppShell>
  );
}

export default function BookingRedirectPage() {
  return (
    <Suspense fallback={<div className="p-8"><SkeletonCard /></div>}>
      <RedirectContent />
    </Suspense>
  );
}
