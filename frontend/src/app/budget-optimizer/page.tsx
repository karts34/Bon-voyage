"use client";

import React, { useEffect, useState } from "react";
import { Save, Sparkles } from "lucide-react";
import { BudgetDonutChart } from "@/components/budget/BudgetCharts";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { InputField, RangeSlider, SelectDropdown } from "@/components/ui/Input";
import { Badge, Card, GlassPanel } from "@/components/ui/Surface";
import { apiRequest, formatINR } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

interface BudgetItem {
  category: string;
  amount_inr: number;
  value_source: "actual" | "user_entered" | "estimated";
  notes: string;
}

interface BudgetResponse {
  total_budget_inr: number;
  estimated_total_inr: number;
  remaining_budget_inr: number;
  per_person_inr: number;
  within_budget: boolean;
  items: BudgetItem[];
  savings_suggestions: string[];
  methodology_note: string;
}

export default function BudgetOptimizerPage() {
  const { pushToast } = useApp();
  const [totalBudget, setTotalBudget] = useState(8000);
  const [passengers, setPassengers] = useState(1);
  const [days, setDays] = useState(3);
  const [transportTier, setTransportTier] = useState("budget");
  const [accomTier, setAccomTier] = useState("mid_range");
  const [foodTier, setFoodTier] = useState("standard");
  const [roundTrip, setRoundTrip] = useState(true);
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [result, setResult] = useState<BudgetResponse | null>(null);

  useEffect(() => {
    const ovList = Object.entries(overrides).map(([category, amount_inr]) => ({
      category,
      amount_inr,
      value_source: "user_entered",
    }));

    apiRequest<BudgetResponse>("/budget/optimize", {
      method: "POST",
      body: JSON.stringify({
        total_budget_inr: Math.max(500, totalBudget),
        passengers,
        days,
        transport_tier: transportTier,
        accommodation_tier: accomTier,
        food_tier: foodTier,
        round_trip: roundTrip,
        overrides: ovList,
      }),
    })
      .then(setResult)
      .catch(() => undefined);
  }, [totalBudget, passengers, days, transportTier, accomTier, foodTier, roundTrip, overrides]);

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div>
          <Badge tone="info">Module 05 · Smart Budget Optimizer</Badge>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
            Interactive Trip Budget Planner
          </h1>
          <p className="text-sm text-aurora-text-secondary mt-1">
            Adjust transport, stay, food, and category sliders with transparent distinction between
            user-entered amounts and calculated estimates.
          </p>
        </div>

        {/* Top KPI Cards */}
        {result && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4">
              <span className="text-xs text-aurora-text-muted">Target Budget</span>
              <div className="text-2xl font-bold text-aurora-text-primary tabular-nums mt-1">
                {formatINR(result.total_budget_inr)}
              </div>
            </Card>
            <Card className="p-4">
              <span className="text-xs text-aurora-text-muted">Estimated Total</span>
              <div className="text-2xl font-bold text-aurora-accent-cyan tabular-nums mt-1">
                {formatINR(result.estimated_total_inr)}
              </div>
            </Card>
            <Card className="p-4">
              <span className="text-xs text-aurora-text-muted">Remaining Balance</span>
              <div
                className={`text-2xl font-bold tabular-nums mt-1 ${
                  result.within_budget ? "text-aurora-status-success" : "text-aurora-status-error"
                }`}
              >
                {formatINR(result.remaining_budget_inr)}
              </div>
            </Card>
            <Card className="p-4">
              <span className="text-xs text-aurora-text-muted">Per Person</span>
              <div className="text-2xl font-bold text-aurora-accent-cyan tabular-nums mt-1">
                {formatINR(result.per_person_inr)}
              </div>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Controls */}
          <Card className="lg:col-span-5 p-5 space-y-4">
            <h2 className="font-heading font-bold text-lg">Trip Parameters</h2>

            <RangeSlider
              label="Total Travel Budget"
              min={1500}
              max={60000}
              step={500}
              value={totalBudget}
              valueLabel={formatINR(totalBudget)}
              onChange={setTotalBudget}
            />

            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Passengers"
                type="number"
                min={1}
                max={20}
                value={passengers}
                onChange={(e) => setPassengers(Math.max(1, Number(e.target.value)))}
              />
              <InputField
                label="Travel Days"
                type="number"
                min={1}
                max={30}
                value={days}
                onChange={(e) => setDays(Math.max(1, Number(e.target.value)))}
              />
            </div>

            <SelectDropdown
              label="Main Transportation Tier"
              value={transportTier}
              onChange={(v) => {
                setTransportTier(v);
                setOverrides({});
              }}
              options={[
                { value: "budget", label: "Budget (Rail / State Bus)" },
                { value: "balanced", label: "Balanced (AC Chair / Sleeper)" },
                { value: "comfort", label: "Comfort (Cab / Flight)" },
              ]}
            />

            <SelectDropdown
              label="Accommodation Tier"
              value={accomTier}
              onChange={(v) => {
                setAccomTier(v);
                setOverrides({});
              }}
              options={[
                { value: "budget", label: "Budget (~₹950/night)" },
                { value: "mid_range", label: "Mid-Range Boutique (~₹2,400/night)" },
                { value: "luxury", label: "Luxury (~₹6,500/night)" },
              ]}
            />

            <SelectDropdown
              label="Food Budget Tier"
              value={foodTier}
              onChange={(v) => {
                setFoodTier(v);
                setOverrides({});
              }}
              options={[
                { value: "economical", label: "Economical (~₹350/day)" },
                { value: "standard", label: "Standard (~₹700/day)" },
                { value: "gourmet", label: "Gourmet (~₹1,400/day)" },
              ]}
            />

            <label className="flex items-center gap-2.5 text-sm cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={roundTrip}
                onChange={(e) => setRoundTrip(e.target.checked)}
                className="h-4 w-4 accent-[#4169FF]"
              />
              <span>Include Return Transportation</span>
            </label>

            <Button
              type="button"
              className="w-full"
              leftIcon={<Sparkles className="h-4 w-4" />}
              onClick={() => {
                setOverrides({});
                setTransportTier("budget");
                setAccomTier(totalBudget < 8000 ? "budget" : "mid_range");
                setFoodTier(totalBudget < 7000 ? "economical" : "standard");
              }}
            >
              Optimize with AI
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              leftIcon={<Save className="h-4 w-4" />}
              onClick={() => {
                if (result) {
                  localStorage.setItem("bv_saved_budget", JSON.stringify(result));
                  pushToast({
                    title: "Budget plan saved",
                    description: `Target ${formatINR(result.total_budget_inr)} · Estimated ${formatINR(result.estimated_total_inr)}`,
                    variant: "success",
                  });
                }
              }}
            >
              Save Budget
            </Button>
          </Card>

          {/* Right Chart & Editable Breakdown */}
          <div className="lg:col-span-7 space-y-5">
            {result && (
              <>
                <Card className="p-5">
                  <h2 className="font-heading font-bold text-lg mb-2">Expense Breakdown</h2>
                  <BudgetDonutChart items={result.items} />
                </Card>

                <GlassPanel className="p-5 space-y-3">
                  <div className="flex items-center gap-2 text-aurora-accent-cyan">
                    <Sparkles className="h-4 w-4" />
                    <h3 className="font-heading font-bold text-base text-aurora-text-primary">
                      AI Optimization Notes
                    </h3>
                  </div>
                  <ul className="space-y-1.5 text-xs text-aurora-text-secondary list-disc pl-4">
                    {result.savings_suggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-aurora-text-muted">{result.methodology_note}</p>
                </GlassPanel>

                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading font-bold text-base">
                      Adjust Individual Categories
                    </h3>
                    <button
                      type="button"
                      onClick={() => setOverrides({})}
                      className="text-xs text-aurora-text-link hover:underline"
                    >
                      Reset Overrides
                    </button>
                  </div>
                  <div className="space-y-3">
                    {result.items.map((item) => (
                      <div
                        key={item.category}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-md bg-aurora-bg-secondary border border-aurora-border-default"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">{item.category}</span>
                            <Badge
                              tone={
                                item.value_source === "user_entered"
                                  ? "info"
                                  : item.value_source === "actual"
                                  ? "success"
                                  : "neutral"
                              }
                            >
                              {item.value_source === "user_entered"
                                ? "User Entered"
                                : item.value_source === "actual"
                                ? "Actual"
                                : "Calculated Estimate"}
                            </Badge>
                          </div>
                          <span className="text-xs text-aurora-text-muted">{item.notes}</span>
                        </div>
                        <input
                          type="number"
                          aria-label={`${item.category} amount in INR`}
                          min={0}
                          value={item.amount_inr}
                          onChange={(e) =>
                            setOverrides((prev) => ({
                              ...prev,
                              [item.category]: Math.max(0, Number(e.target.value)),
                            }))
                          }
                          className="w-32 min-h-[40px] bg-aurora-bg-input border border-aurora-border-default rounded-md px-3 text-sm font-bold text-aurora-accent-cyan tabular-nums text-right"
                        />
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
