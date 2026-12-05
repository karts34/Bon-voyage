"use client";

import React from "react";
import Link from "next/link";
import { Bell, Globe, LogOut, Shield, Sliders, User } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Card } from "@/components/ui/Surface";
import { PermissionDeniedState } from "@/components/ui/SystemStates";
import { useApp } from "@/stores/app-provider";

export default function ProfilePage() {
  const { user, logout } = useApp();

  if (!user) {
    return (
      <AppShell>
        <div className="p-6 py-16">
          <PermissionDeniedState message="Sign in to view and manage your BON VOYAGE profile." />
        </div>
      </AppShell>
    );
  }

  const links = [
    { href: "/profile/edit", label: "Edit Profile", desc: "Name, home city & optional contact", icon: User },
    { href: "/settings/preferences", label: "Travel Preferences", desc: "Favourite modes & ranking style", icon: Sliders },
    { href: "/settings/language", label: "Language Settings", desc: "English, Tamil (தமிழ்) & Hindi (हिन्दी)", icon: Globe },
    { href: "/settings/notifications", label: "Notification Settings", desc: "Price alerts, disruptions & reminders", icon: Bell },
    { href: "/settings/security", label: "Account & Security", desc: "Data export & account deletion", icon: Shield },
  ];

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <Card elevated className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-aurora-primary flex items-center justify-center text-xl font-bold">
              {user.full_name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading font-bold text-2xl">{user.full_name}</h1>
                <Badge tone="info" className="capitalize">{user.role}</Badge>
              </div>
              <p className="text-sm text-aurora-text-secondary">{user.email}</p>
            </div>
          </div>
          <Button variant="danger" size="sm" leftIcon={<LogOut className="h-4 w-4" />} onClick={logout}>
            Logout
          </Button>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg bg-aurora-bg-card border border-aurora-border-default hover:border-aurora-border-active p-5 flex items-start gap-3.5 transition-colors"
              >
                <div className="h-10 w-10 rounded-md bg-aurora-bg-elevated flex items-center justify-center text-aurora-accent-cyan shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-base">{item.label}</h2>
                  <p className="text-xs text-aurora-text-secondary mt-0.5">{item.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
