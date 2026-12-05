"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { InputField, RangeSlider, SearchBar, SelectDropdown } from "@/components/ui/Input";
import {
  Badge,
  Breadcrumbs,
  Card,
  DataStatusBadge,
  GlassPanel,
  Modal,
  Tabs,
} from "@/components/ui/Surface";
import {
  EmptyState,
  ErrorState,
  MaintenanceNotice,
  OfflineNotice,
  PermissionDeniedState,
  SkeletonCard,
} from "@/components/ui/SystemStates";

export default function DesignSystemPage() {
  const [tab, setTab] = useState("buttons");
  const [slider, setSlider] = useState(2500);
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Design System" }]} />
        <div>
          <Badge tone="info">Midnight Aurora Design System</Badge>
          <h1 className="font-heading font-extrabold text-3xl mt-2">
            BON VOYAGE Component Library Showcase
          </h1>
          <p className="text-sm text-aurora-text-secondary mt-1">
            8-point spacing, glassmorphic surfaces, honest status badges, and accessible controls.
          </p>
        </div>

        <Tabs
          activeId={tab}
          onChange={setTab}
          items={[
            { id: "buttons", label: "Buttons & Badges" },
            { id: "inputs", label: "Inputs & Controls" },
            { id: "states", label: "System States" },
          ]}
        />

        {tab === "buttons" && (
          <Card className="p-6 space-y-6">
            <div className="flex flex-wrap gap-3">
              <Button variant="primary">Primary Gradient</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="cyan">Cyan Action</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button loading>Loading</Button>
              <Button variant="secondary" onClick={() => setModalOpen(true)}>
                Open Modal
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <DataStatusBadge status="LIVE_VERIFIED" />
              <DataStatusBadge status="ESTIMATED" />
              <DataStatusBadge status="DEMONSTRATION" />
              <DataStatusBadge status="STALE" />
              <DataStatusBadge status="UNAVAILABLE" />
            </div>
          </Card>
        )}

        {tab === "inputs" && (
          <GlassPanel className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <SearchBar value="" onChange={() => undefined} placeholder="Search component..." />
            <InputField label="Email Address" placeholder="traveler@bonvoyage.in" />
            <SelectDropdown
              label="Transport Priority"
              value="balanced"
              onChange={() => undefined}
              options={[
                { value: "balanced", label: "Balanced" },
                { value: "cheapest", label: "Cheapest" },
              ]}
            />
            <RangeSlider
              label="Budget Cap"
              min={500}
              max={10000}
              value={slider}
              valueLabel={`₹${slider}`}
              onChange={setSlider}
            />
          </GlassPanel>
        )}

        {tab === "states" && (
          <div className="space-y-4">
            <SkeletonCard />
            <EmptyState title="Empty State" description="No journeys matched current filters." />
            <OfflineNotice />
            <ErrorState message="Sample provider timeout error state." />
            <PermissionDeniedState />
            <MaintenanceNotice />
          </div>
        )}

        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Midnight Aurora Modal">
          <p className="text-sm text-aurora-text-secondary">
            Accessible modal dialog following Midnight Aurora surface contrast guidelines.
          </p>
        </Modal>
      </div>
    </AppShell>
  );
}
