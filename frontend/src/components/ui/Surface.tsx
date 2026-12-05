"use client";

import React from "react";
import { ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useApp } from "@/stores/app-provider";

export function Card({
  children,
  className = "",
  elevated = false,
}: {
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border border-aurora-border-default ${
        elevated ? "bg-aurora-bg-elevated shadow-aurora-md" : "bg-aurora-bg-card shadow-aurora-sm"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function GlassPanel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`aurora-glass rounded-xl ${className}`}>{children}</div>;
}

export type BadgeTone = "info" | "success" | "warning" | "error" | "violet" | "neutral";

const TONE_MAP: Record<BadgeTone, string> = {
  info: "bg-aurora-status-info/15 text-aurora-status-info border-aurora-status-info/30",
  success: "bg-aurora-status-success/15 text-aurora-status-success border-aurora-status-success/30",
  warning: "bg-aurora-status-warning/15 text-aurora-status-warning border-aurora-status-warning/30",
  error: "bg-aurora-status-error/15 text-aurora-status-error border-aurora-status-error/30",
  violet: "bg-aurora-accent-violet/20 text-aurora-accent-purpleGlow border-aurora-accent-violet/40",
  neutral: "bg-aurora-bg-elevated text-aurora-text-secondary border-aurora-border-default",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs font-medium border whitespace-nowrap ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function DataStatusBadge({ status }: { status?: string }) {
  const s = (status || "DEMONSTRATION").toUpperCase();
  if (s === "LIVE_VERIFIED") return <Badge tone="success">Live Verified</Badge>;
  if (s === "ESTIMATED") return <Badge tone="info">Estimated Data</Badge>;
  if (s === "STALE") return <Badge tone="warning">Stale Data</Badge>;
  if (s === "UNAVAILABLE") return <Badge tone="error">Unavailable</Badge>;
  return <Badge tone="violet">Demonstration Data</Badge>;
}

export function Tabs({
  items,
  activeId,
  onChange,
}: {
  items: { id: string; label: string; count?: number }[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div
      role="tablist"
      className="inline-flex flex-wrap gap-1.5 p-1 bg-aurora-bg-secondary border border-aurora-border-default rounded-md"
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(item.id)}
            className={`min-h-[40px] px-3.5 rounded-sm text-sm font-medium transition-all ${
              active
                ? "bg-aurora-primary text-aurora-text-primary shadow-aurora-sm"
                : "text-aurora-text-secondary hover:text-aurora-text-primary hover:bg-aurora-bg-card"
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="ml-1.5 text-xs opacity-80 tabular-nums">({item.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-xl bg-aurora-bg-elevated border border-aurora-border-active/60 shadow-aurora-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-aurora-border-default">
          <h3 className="font-heading font-bold text-lg text-aurora-text-primary">{title}</h3>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-sm text-aurora-text-muted hover:text-aurora-text-primary hover:bg-aurora-bg-card"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-aurora-text-muted flex-wrap">
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5" />}
          {item.href ? (
            <Link href={item.href} className="hover:text-aurora-text-link transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-aurora-text-secondary font-medium">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto rounded-md bg-aurora-bg-elevated border border-aurora-border-active/60 p-3.5 shadow-aurora-md flex items-start justify-between gap-3"
        >
          <div>
            <p className="text-sm font-semibold text-aurora-text-primary">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-aurora-text-secondary mt-0.5">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(toast.id)}
            className="text-aurora-text-muted hover:text-aurora-text-primary p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
