"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { Badge, Card } from "@/components/ui/Surface";
import { apiRequest } from "@/lib/api";
import { AuthUser, useApp } from "@/stores/app-provider";

export default function AdminLoginPage() {
  const router = useRouter();
  const { loginWithToken, pushToast } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiRequest<{ access_token: string; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (res.user.role !== "admin") {
        setError("This account does not have administrator privileges.");
        setLoading(false);
        return;
      }
      loginWithToken(res.access_token, res.user);
      pushToast({ title: "Signed in to Admin Console", variant: "success" });
      router.push("/admin");
    } catch (err) {
      setError((err as Error).message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <Card elevated className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-aurora-accent-purpleGlow">
            <ShieldCheck className="h-5 w-5" />
            <Badge tone="violet">Role-Protected Admin Portal</Badge>
          </div>
          <h1 className="font-heading font-bold text-2xl">Admin Sign In</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <InputField
              label="Admin Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <InputField
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                setEmail("admin@bonvoyage.in");
                setPassword("Admin@BonVoyage2026!");
              }}
              className="text-xs text-aurora-accent-cyan hover:underline"
            >
              Fill Demo Admin Credentials
            </button>
            {error && <p className="text-xs text-aurora-status-error">{error}</p>}
            <Button type="submit" loading={loading} className="w-full">
              Sign In to Admin Console
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
