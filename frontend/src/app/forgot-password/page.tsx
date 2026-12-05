"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { Card } from "@/components/ui/Surface";
import { apiRequest } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setNotice(res.message);
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <Card elevated className="p-6 sm:p-8 space-y-5">
          <h1 className="font-heading font-bold text-2xl">Forgot Password</h1>
          <p className="text-sm text-aurora-text-secondary">
            Enter your account email to request password recovery instructions.
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <InputField
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />
            <Button type="submit" loading={loading} className="w-full">
              Request Reset
            </Button>
          </form>
          {notice && (
            <div className="p-3 rounded-md bg-aurora-status-info/15 border border-aurora-status-info/30 text-xs text-aurora-text-secondary">
              {notice}
            </div>
          )}
          <Link href="/login" className="block text-center text-xs text-aurora-text-link hover:underline">
            Back to Sign In
          </Link>
        </Card>
      </div>
    </AppShell>
  );
}
