import React from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { MaintenanceNotice } from "@/components/ui/SystemStates";

export default function MaintenancePage() {
  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <MaintenanceNotice />
      </div>
    </AppShell>
  );
}
