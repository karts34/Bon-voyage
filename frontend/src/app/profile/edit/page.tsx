"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { Breadcrumbs, Card } from "@/components/ui/Surface";
import { PermissionDeniedState } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function EditProfilePage() {
  const router = useRouter();
  const { user, refreshProfile, pushToast } = useApp();
  const [fullName, setFullName] = useState("");
  const [homeCity, setHomeCity] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!user) return;
    apiRequest<{ full_name: string; home_city: string; phone_optional?: string }>("/profile")
      .then((p) => {
        setFullName(p.full_name || "");
        setHomeCity(p.home_city || "");
        setPhone(p.phone_optional || "");
      })
      .catch(() => undefined);
  }, [user]);

  if (!user) {
    return (
      <AppShell>
        <div className="p-6 py-16"><PermissionDeniedState /></div>
      </AppShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/profile", {
        method: "PATCH",
        body: JSON.stringify({ full_name: fullName, home_city: homeCity, phone_optional: phone || null }),
      });
      await refreshProfile();
      pushToast({ title: "Profile updated", variant: "success" });
      router.push("/profile");
    } catch (err) {
      pushToast({ title: "Update failed", description: (err as Error).message, variant: "error" });
    }
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl space-y-6">
        <Breadcrumbs items={[{ label: "Profile", href: "/profile" }, { label: "Edit Profile" }]} />
        <Card className="p-6 space-y-4">
          <h1 className="font-heading font-bold text-2xl">Edit Profile</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <InputField label="Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <InputField label="Home City" value={homeCity} onChange={(e) => setHomeCity(e.target.value)} />
            <InputField label="Optional Contact Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Button type="submit">Save Profile</Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
