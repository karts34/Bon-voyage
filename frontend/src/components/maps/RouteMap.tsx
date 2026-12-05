"use client";

import React, { useMemo, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Badge } from "@/components/ui/Surface";

export interface RouteSegmentPoint {
  sequence_order: number;
  mode_code: string;
  from_label: string;
  to_label: string;
  from_lat: number;
  from_lng: number;
  to_lat: number;
  to_lng: number;
  duration_mins: number;
  estimated_cost_inr: number;
  transfer_wait_mins?: number;
}

export interface RouteOption {
  id: string;
  title: string;
  is_multimodal: boolean;
  distance_km: number;
  total_duration_mins: number;
  estimated_total_cost_inr: number;
  transfers_count: number;
  is_schematic_demo: boolean;
  feasibility_verified: boolean;
  data_status: string;
  segments: RouteSegmentPoint[];
}

/**
 * Interactive Dark Midnight Aurora Geographical Route Map.
 * Renders normalized route coordinates with primary electric blue (#4169FF),
 * alternative aurora violet (#7955FF), and cyan (#35D5F2) destination markers.
 * Works reliably across offline/headless/WebGL-free devices without broken tile requests.
 */
export function RouteMap({
  routes,
  selectedRouteId,
  onSelectRoute,
}: {
  routes: RouteOption[];
  selectedRouteId?: string;
  onSelectRoute?: (id: string) => void;
}) {
  const [zoom, setZoom] = useState(1);

  const projection = useMemo(() => {
    const allPoints: { lat: number; lng: number }[] = [];
    for (const r of routes) {
      for (const s of r.segments) {
        allPoints.push({ lat: s.from_lat, lng: s.from_lng });
        allPoints.push({ lat: s.to_lat, lng: s.to_lng });
      }
    }
    if (!allPoints.length) {
      return (lat: number, lng: number) => ({ x: 400, y: 225, lat, lng });
    }
    const lats = allPoints.map((p) => p.lat);
    const lngs = allPoints.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const padLat = Math.max(0.25, (maxLat - minLat) * 0.2);
    const padLng = Math.max(0.25, (maxLng - minLng) * 0.2);

    return (lat: number, lng: number) => {
      const normX = (lng - (minLng - padLng)) / Math.max(0.01, maxLng - minLng + padLng * 2);
      const normY = 1 - (lat - (minLat - padLat)) / Math.max(0.01, maxLat - minLat + padLat * 2);
      return {
        x: Math.round(70 + normX * 660),
        y: Math.round(50 + normY * 350),
      };
    };
  }, [routes]);

  const activeRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];

  return (
    <div className="relative rounded-xl overflow-hidden bg-aurora-bg-secondary border border-aurora-border-default h-full min-h-[380px] flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-aurora-border-default bg-aurora-bg-card/70">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-aurora-accent-cyan" />
          <span className="text-xs font-semibold text-aurora-text-primary">
            Midnight Aurora Route Canvas
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom in map"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            className="p-1.5 rounded-sm bg-aurora-bg-elevated border border-aurora-border-default hover:border-aurora-border-active text-aurora-text-primary"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Zoom out map"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
            className="p-1.5 rounded-sm bg-aurora-bg-elevated border border-aurora-border-default hover:border-aurora-border-active text-aurora-text-primary"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Recenter map"
            onClick={() => setZoom(1)}
            className="p-1.5 rounded-sm bg-aurora-bg-elevated border border-aurora-border-default hover:border-aurora-border-active text-aurora-text-primary"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <Badge tone="violet">Schematic Corridor</Badge>
        </div>
      </div>

      <div className="relative flex-1 bg-aurora-hero overflow-hidden">
        <svg
          viewBox="0 0 800 450"
          className="w-full h-full min-h-[320px] transition-transform duration-200"
          style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
          role="img"
          aria-label="Interactive multimodal route map visualization"
        >
          {/* Subtle coordinate grid */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1B2C50" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="800" height="450" fill="url(#grid)" />

          {/* Alternative routes in Aurora Violet */}
          {routes
            .filter((r) => r.id !== activeRoute?.id)
            .map((route, rIdx) => {
              const offset = (rIdx + 1) * 14;
              return route.segments.map((seg, idx) => {
                const p1 = projection(seg.from_lat, seg.from_lng);
                const p2 = projection(seg.to_lat, seg.to_lng);
                const mx = (p1.x + p2.x) / 2 + offset;
                const my = (p1.y + p2.y) / 2 - offset;
                return (
                  <path
                    key={`${route.id}-${idx}`}
                    d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                    stroke="#7955FF"
                    strokeWidth="3"
                    strokeDasharray="6 6"
                    strokeOpacity="0.65"
                    fill="none"
                    className="cursor-pointer"
                    onClick={() => onSelectRoute?.(route.id)}
                  />
                );
              });
            })}

          {/* Primary selected route in Electric Blue & Neon Cyan */}
          {activeRoute?.segments.map((seg, idx) => {
            const p1 = projection(seg.from_lat, seg.from_lng);
            const p2 = projection(seg.to_lat, seg.to_lng);
            const isWalk = seg.mode_code === "walking";
            const isFirst = idx === 0;
            const isLast = idx === activeRoute.segments.length - 1;
            const shortFrom = seg.from_label.split("(")[0].trim();
            const shortTo = seg.to_label.split("(")[0].trim();

            return (
              <g key={`active-${idx}`}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={isWalk ? "#35D5F2" : "#4169FF"}
                  strokeWidth={isWalk ? "3" : "5"}
                  strokeDasharray={isWalk ? "5 5" : undefined}
                  strokeLinecap="round"
                />
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={isFirst ? "8" : "5"}
                  fill="#05091B"
                  stroke={isFirst ? "#35D5F2" : "#A16BFF"}
                  strokeWidth={isFirst ? "3" : "2"}
                />
                {isFirst && (
                  <text
                    x={p1.x}
                    y={p1.y + 24}
                    textAnchor="middle"
                    fill="#F7F8FF"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {shortFrom}
                  </text>
                )}
                {isLast && (
                  <>
                    <circle cx={p2.x} cy={p2.y} r="9" fill="#35D5F2" stroke="#F7F8FF" strokeWidth="2" />
                    <text
                      x={p2.x}
                      y={p2.y - 16}
                      textAnchor="middle"
                      fill="#54E8FF"
                      fontSize="12"
                      fontWeight="700"
                    >
                      {shortTo}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-aurora-bg-main/85 border border-aurora-border-default text-[11px]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-4 bg-aurora-accent-electric rounded-sm" />
              Primary Route
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-4 bg-aurora-accent-violet rounded-sm" />
              Alternative
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-aurora-accent-cyan" />
              Destination / Hub
            </span>
          </div>
          <span className="text-aurora-text-muted">OpenStreetMap / MapLibre compatible schema</span>
        </div>
      </div>
    </div>
  );
}
