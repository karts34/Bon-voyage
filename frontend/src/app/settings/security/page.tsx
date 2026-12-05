"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Breadcrumbs, Card, Modal } from "@/components/ui/Surface";
import { PermissionDeniedState } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function AccountSecurityPage() {
  const router = useRouter();
  const { user, logout, pushToast } = useApp();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!user) {
    return <AppShell><div className="p-6 py-16"><PermissionDeniedState /></div></AppShell>;
  }

  const handleExport = async () => {
    try {
      const data = await apiRequest("/profile/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "bon-voyage-account-export.json";
      a.click();
      URL.revokeObjectURL(url);
      pushToast({ title: "Account data exported", variant: "success" });
    } catch (err) {
      pushToast({ title: "Export failed", description: (err as Error).message, variant: "error" });
    }
  };

  const handleDelete = async () => {
    try {
      await apiRequest("/profile", { method: "DELETE" });
      logout();
      pushToast({ title: "Account permanently deleted", variant: "info" });
      router.push("/");
    } catch (err) {
      pushToast({ title: "Delete failed", description: (err as Error).message, variant: "error" });
    }
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl space-y-6">
        <Breadcrumbs items={[{ label: "Profile", href: "/profile" }, { label: "Account & Security" }]} />
        <Card className="p-6 space-y-5">
          <h1 className="font-heading font-bold text-2xl">Account & Security Settings</h1>
          <div className="p-4 rounded-md bg-aurora-bg-secondary border border-aurora-border-default flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-sm">Export Account Data</h2>
              <p className="text-xs text-aurora-text-muted">Download your profile and saved trips as JSON.</p>
            </div>
            <Button variant="secondary" size="sm" leftIcon={<Download className="h-4 w-4" />} onClick={handleExport}>
              Export
            </Button>
          </div>

          <div className="p-4 rounded-md bg-aurora-status-error/10 border border-aurora-status-error/30 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-sm text-aurora-status-error">Delete Account</h2>
              <p className="text-xs text-aurora-text-secondary">Permanently remove your account and personal records.</p>
            </div>
            <Button variant="danger" size="sm" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          </div>
        </Card>

        <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Confirm Account Deletion">
          <div className="space-y-4 text-sm">
            <p className="text-aurora-text-secondary">
              This action permanently deletes your profile, saved trips, and preferences. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(false)}>Cancel</Button>
              <Button variant="danger" size="sm" onClick={handleDelete}>Permanently Delete</Button>
            </div>
          </div>
        </Modal>
      </div>
    </AppShell>
  );
}
