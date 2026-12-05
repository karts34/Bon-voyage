"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, Compass, Lock, WifiOff, Wrench } from "lucide-react";
import { Button } from "./Button";

export function SkeletonCard() {
  return (
    <div className="rounded-lg bg-aurora-bg-card border border-aurora-border-default p-4 animate-pulse space-y-3">
      <div className="h-4 bg-aurora-bg-elevated rounded-sm w-2/3" />
      <div className="h-3 bg-aurora-bg-elevated rounded-sm w-1/2" />
      <div className="h-10 bg-aurora-bg-elevated rounded-md w-full" />
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-xl bg-aurora-bg-card/70 border border-aurora-border-default p-8 text-center flex flex-col items-center gap-3">
      <div className="h-12 w-12 rounded-full bg-aurora-bg-elevated border border-aurora-border-active/40 flex items-center justify-center text-aurora-accent-cyan">
        <Compass className="h-6 w-6" />
      </div>
      <h3 className="font-heading font-bold text-lg text-aurora-text-primary">{title}</h3>
      <p className="text-sm text-aurora-text-secondary max-w-md">{description}</p>
      {actionHref && actionLabel && (
        <Link href={actionHref}>
          <Button variant="primary" size="sm">
            {actionLabel}
          </Button>
        </Link>
      )}
      {onAction && actionLabel && !actionHref && (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl bg-aurora-status-error/10 border border-aurora-status-error/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-aurora-status-error shrink-0 mt-0.5" />
        <div>
          <h3 className="font-heading font-bold text-base text-aurora-text-primary">{title}</h3>
          <p className="text-sm text-aurora-text-secondary mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function OfflineNotice() {
  return (
    <div className="rounded-xl bg-aurora-status-warning/10 border border-aurora-status-warning/30 p-6 flex items-start gap-3">
      <WifiOff className="h-5 w-5 text-aurora-status-warning shrink-0 mt-0.5" />
      <div>
        <h3 className="font-heading font-bold text-base text-aurora-text-primary">
          You are currently offline
        </h3>
        <p className="text-sm text-aurora-text-secondary mt-1">
          Live search and AI chat require a connection. Your cached pages and saved itineraries
          remain accessible offline.
        </p>
      </div>
    </div>
  );
}

export function PermissionDeniedState({
  message = "You do not have permission to view this page.",
}: {
  message?: string;
}) {
  return (
    <div className="rounded-xl bg-aurora-bg-card border border-aurora-status-error/40 p-8 text-center flex flex-col items-center gap-3 max-w-lg mx-auto">
      <div className="h-12 w-12 rounded-full bg-aurora-status-error/15 flex items-center justify-center text-aurora-status-error">
        <Lock className="h-6 w-6" />
      </div>
      <h2 className="font-heading font-bold text-xl text-aurora-text-primary">Access Restricted</h2>
      <p className="text-sm text-aurora-text-secondary">{message}</p>
      <div className="flex gap-3 mt-2">
        <Link href="/login">
          <Button variant="primary" size="sm">Sign In</Button>
        </Link>
        <Link href="/">
          <Button variant="secondary" size="sm">Return Home</Button>
        </Link>
      </div>
    </div>
  );
}

export function MaintenanceNotice() {
  return (
    <div className="rounded-xl bg-aurora-bg-card border border-aurora-border-active/40 p-8 text-center flex flex-col items-center gap-3 max-w-lg mx-auto">
      <div className="h-12 w-12 rounded-full bg-aurora-accent-violet/20 flex items-center justify-center text-aurora-accent-cyan">
        <Wrench className="h-6 w-6" />
      </div>
      <h2 className="font-heading font-bold text-xl text-aurora-text-primary">
        Scheduled Platform Maintenance
      </h2>
      <p className="text-sm text-aurora-text-secondary">
        BON VOYAGE services are undergoing routine upgrades. Saved itineraries remain available locally.
      </p>
    </div>
  );
}
