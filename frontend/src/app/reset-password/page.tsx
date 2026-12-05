"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { Card } from "@/components/ui/Surface";
import { apiRequest } from "@/lib/api";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [pwd, setPwd] = useState("");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, new_password: pwd }),
      });
    } catch (err) {
      setMsg((err as Error).message);
    }
  };

  return (
    <AppShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <Card elevated className="p-6 sm:p-8 space-y-5">
          <h1 className="font-heading font-bold text-2xl">Reset Password</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <InputField label="Reset Token" required value={token} onChange={(e) => setToken(e.target.value)} />
            <InputField
              label="New Password"
              type="password"
              required
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
            />
            <Button type="submit" className="w-full">Update Password</Button>
          </form>
          {msg && <p className="text-xs text-aurora-status-warning">{msg}</p>}
          <Link href="/login" className="block text-center text-xs text-aurora-text-link hover:underline">
            Return to Login
          </Link>
        </Card>
      </div>
    </AppShell>
  );
}
