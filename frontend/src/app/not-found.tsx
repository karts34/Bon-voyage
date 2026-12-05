import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Surface";

export default function NotFound() {
  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <Card className="p-8 space-y-4">
          <div className="text-5xl font-heading font-extrabold text-aurora-accent-cyan tabular-nums">
            404
          </div>
          <h1 className="font-heading font-bold text-2xl">Destination Not Found</h1>
          <p className="text-sm text-aurora-text-secondary">
            This route does not exist on BON VOYAGE. Let&apos;s get your journey back on track.
          </p>
          <Link href="/" className="inline-block">
            <Button>Return Home</Button>
          </Link>
        </Card>
      </div>
    </AppShell>
  );
}
