"use client";

import React from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { ErrorState } from "@/components/ui/SystemStates";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-16">
        <ErrorState
          title="Unexpected Application Error"
          message={error?.message || "An unexpected runtime error occurred."}
          onRetry={reset}
        />
      </div>
    </AppShell>
  );
}
