"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Surface";
import { apiRequest } from "@/lib/api";

export default function VerifyEmailPage() {
  const [statusMsg, setStatusMsg] = useState("");

  const checkVerification = async () => {
    try {
      const res = await apiRequest<{ message: string }>("/auth/verify-email", { method: "POST" });
      setStatusMsg(res.message);
    } catch (err) {
      setStatusMsg((err as Error).message);
    }
  };

  return (
    <AppShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <Card elevated className="p-6 sm:p-8 text-center space-y-4">
          <div className="h-12 w-12 mx-auto rounded-full bg-aurora-bg-elevated flex items-center justify-center text-aurora-accent-cyan">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="font-heading font-bold text-2xl">Email Verification</h1>
          <p className="text-sm text-aurora-text-secondary">
            Verify your email address when SMTP or Firebase verification is configured.
          </p>
          <Button onClick={checkVerification} className="w-full">
            Check Verification Delivery Status
          </Button>
          {statusMsg && <p className="text-xs text-aurora-status-info">{statusMsg}</p>}
          <Link href="/dashboard" className="block text-xs text-aurora-text-link hover:underline">
            Go to Dashboard
          </Link>
        </Card>
      </div>
    </AppShell>
  );
}
