"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge, Card } from "@/components/ui/Surface";

import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

const STEPS = [
  {
    step: "01",
    title: "Discover every destination",
    desc: "Explore India's hill stations, coastal metros, heritage capitals, and curated local attractions with honest entry fee and timing notes.",
    img: "/images/onboarding/onboarding-explore.webp",
    badge: "Screen A · Discover",
  },
  {
    step: "02",
    title: "Compare every transport option",
    desc: "Evaluate trains, buses, flights, metro, cabs, and multimodal combinations side-by-side by cost, duration, and transfer feasibility.",
    img: "/images/onboarding/onboarding-transport.webp",
    badge: "Screen B · Compare",
  },
  {
    step: "03",
    title: "Plan smarter with AI",
    desc: "Optimize your complete trip budget, generate editable day-by-day itineraries, and get transparent recommendations in English, Tamil, or Hindi.",
    img: "/images/onboarding/onboarding-ai.webp",
    badge: "Screen C · Plan & Travel",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user } = useApp();
  const [idx, setIdx] = useState(0);
  const current = STEPS[idx];

  const completeOnboarding = async () => {
    localStorage.setItem("bv_onboarding_done", "true");
    if (user) {
      await apiRequest("/profile", {
        method: "PATCH",
        body: JSON.stringify({ onboarding_completed: true }),
      }).catch(() => undefined);
    }
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-aurora-hero flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between">
        <BrandLogo />
        <Button variant="ghost" size="sm" onClick={completeOnboarding}>
          Skip
        </Button>
      </div>

      <Card elevated className="max-w-4xl w-full mx-auto overflow-hidden my-6">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative h-64 md:h-96 bg-aurora-bg-secondary">
            <Image
              src={current.img}
              alt={current.title}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <Badge tone="info">{current.badge}</Badge>
              <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-aurora-text-primary">
                {current.title}
              </h1>
              <p className="text-sm text-aurora-text-secondary leading-relaxed">
                {current.desc}
              </p>
            </div>

            <div className="space-y-5">
              {/* Progress Indicators */}
              <div className="flex items-center gap-2" aria-label="Onboarding progress">
                {STEPS.map((s, sIdx) => (
                  <button
                    key={s.step}
                    type="button"
                    aria-label={`Step ${sIdx + 1}: ${s.title}`}
                    onClick={() => setIdx(sIdx)}
                    className={`h-2 rounded-full transition-all ${
                      sIdx === idx
                        ? "w-10 bg-aurora-accent-cyan"
                        : "w-3 bg-aurora-border-default"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between gap-3">
                {idx > 0 ? (
                  <Button variant="secondary" onClick={() => setIdx((i) => i - 1)}>
                    Back
                  </Button>
                ) : (
                  <span />
                )}
                {idx < STEPS.length - 1 ? (
                  <Button
                    onClick={() => setIdx((i) => i + 1)}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    onClick={completeOnboarding}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Get Started
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <p className="text-center text-xs text-aurora-text-muted">
        BON VOYAGE — One Journey. Every Possibility.
      </p>
    </div>
  );
}
