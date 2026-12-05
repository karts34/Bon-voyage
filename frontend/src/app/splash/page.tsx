"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      const done = localStorage.getItem("bv_onboarding_done");
      router.push(done ? "/" : "/onboarding");
    }, 1800);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="min-h-screen bg-aurora-hero flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="aurora-ambient-orb absolute h-96 w-96 rounded-full" />
      <div className="relative z-10 flex flex-col items-center text-center space-y-5">
        <BrandLogo size="hero" showTagline href="" />
        <p className="text-sm text-aurora-text-secondary">
          All Transport. All Prices. One AI.
        </p>
        <div
          role="progressbar"
          aria-label="Loading BON VOYAGE"
          className="w-40 h-1.5 rounded-full bg-aurora-bg-elevated overflow-hidden"
        >
          <div className="h-full w-1/2 bg-aurora-cyan animate-pulse rounded-full" />
        </div>
        <Link href="/onboarding" className="text-xs text-aurora-text-link hover:underline pt-2">
          Continue immediately →
        </Link>
      </div>
    </div>
  );
}
