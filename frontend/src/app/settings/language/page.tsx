"use client";

import React from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { Breadcrumbs, Card } from "@/components/ui/Surface";
import { apiRequest } from "@/lib/api";
import { LOCALE_LABELS, SupportedLocale } from "@/lib/i18n";
import { useApp } from "@/stores/app-provider";

export default function LanguageSettingsPage() {
  const { locale, setLocale, user, pushToast } = useApp();

  const handleSelect = async (next: SupportedLocale) => {
    setLocale(next);
    if (user) {
      await apiRequest("/profile", {
        method: "PATCH",
        body: JSON.stringify({ preferred_language: next }),
      }).catch(() => undefined);
    }
    pushToast({ title: `Language switched to ${LOCALE_LABELS[next]}`, variant: "success" });
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl space-y-6">
        <Breadcrumbs items={[{ label: "Profile", href: "/profile" }, { label: "Language Settings" }]} />
        <Card className="p-6 space-y-4">
          <h1 className="font-heading font-bold text-2xl">Multilingual Settings</h1>
          <p className="text-sm text-aurora-text-secondary">
            Choose your preferred interface and AI Travel Assistant language.
          </p>
          <div className="space-y-2.5">
            {(Object.entries(LOCALE_LABELS) as [SupportedLocale, string][]).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => handleSelect(code)}
                className={`w-full min-h-[48px] px-4 rounded-md border flex items-center justify-between text-sm font-medium ${
                  locale === code
                    ? "bg-aurora-bg-elevated border-aurora-border-active text-aurora-accent-cyan"
                    : "bg-aurora-bg-input border-aurora-border-default text-aurora-text-primary"
                }`}
              >
                <span>{label}</span>
                {locale === code && <span className="text-xs">Active</span>}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
