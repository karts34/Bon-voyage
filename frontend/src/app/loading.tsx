import React from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function Loading() {
  return (
    <div className="min-h-screen bg-aurora-hero flex flex-col items-center justify-center p-6 gap-5">
      <BrandLogo size="lg" showTagline href="" />
      <div className="flex items-center gap-2.5 text-xs text-aurora-text-secondary">
        <span
          className="h-4 w-4 rounded-full border-2 border-aurora-accent-cyan border-t-transparent animate-spin"
          aria-hidden="true"
        />
        <span>Loading BON VOYAGE...</span>
      </div>
    </div>
  );
}
