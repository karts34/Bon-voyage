"use client";

import React from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/api";

const CHART_COLORS = [
  "#4169FF",
  "#7955FF",
  "#35D5F2",
  "#258BFF",
  "#A16BFF",
  "#54E8FF",
  "#FFCA62",
  "#37D98B",
];

export function BudgetDonutChart({
  items,
}: {
  items: { category: string; amount_inr: number }[];
}) {
  const nonZero = items.filter((i) => i.amount_inr > 0);
  const summaryText = nonZero
    .map((i) => `${i.category}: ${formatINR(i.amount_inr)}`)
    .join("; ");

  return (
    <div className="w-full" aria-label={`Expense breakdown chart: ${summaryText}`}>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={nonZero}
              dataKey="amount_inr"
              nameKey="category"
              innerRadius={58}
              outerRadius={92}
              paddingAngle={3}
            >
              {nonZero.map((entry, idx) => (
                <Cell
                  key={entry.category}
                  fill={CHART_COLORS[idx % CHART_COLORS.length]}
                  stroke="#05091B"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number) => formatINR(value)}
              contentStyle={{
                backgroundColor: "#15264A",
                borderColor: "#536DFF",
                borderRadius: "12px",
                color: "#F7F8FF",
                fontSize: "12px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <p className="sr-only">{summaryText}</p>
    </div>
  );
}

export function TransportCostBarChart({
  data,
}: {
  data: { name: string; price: number; durationHrs: number }[];
}) {
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
          <XAxis dataKey="name" stroke="#8796BA" fontSize={12} />
          <YAxis stroke="#8796BA" fontSize={12} />
          <Tooltip
            formatter={(val: number, name: string) =>
              name === "price" ? formatINR(val) : `${val}h`
            }
            contentStyle={{
              backgroundColor: "#15264A",
              borderColor: "#536DFF",
              borderRadius: "12px",
              color: "#F7F8FF",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="price" name="Est. Price (INR)" fill="#35D5F2" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
