"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { Badge, Card } from "@/components/ui/Surface";
import { apiRequest } from "@/lib/api";
import { AuthUser, useApp } from "@/stores/app-provider";

export default function RegisterPage() {
  const router = useRouter();
  const { loginWithToken, pushToast } = useApp();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPwd) {
      setError("Passwords do not match.");
      return;
    }
    if (!acceptTerms) {
      setError("Please accept the Terms & Conditions and Privacy Policy.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ access_token: string; user: AuthUser }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      loginWithToken(res.access_token, res.user);
      pushToast({ title: "Account created!", variant: "success" });
      router.push("/dashboard");
    } catch (err) {
      setError((err as Error).message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-aurora-bg-main">
      <div className="relative hidden lg:flex flex-col justify-between p-10 bg-aurora-hero overflow-hidden border-r border-aurora-border-default">
        <Image
          src="/images/transport/flight.webp"
          alt="BON VOYAGE twilight airplane flight"
          fill
          className="object-cover opacity-35"
        />
        <div className="relative z-10">
          <BrandLogo size="lg" showTagline />
        </div>
        <div className="relative z-10 space-y-4 max-w-md">
          <Badge tone="info">Personal Travel Workspace</Badge>
          <h1 className="font-heading font-extrabold text-4xl leading-tight">
            Plan Smarter Journeys Across India
          </h1>
          <p className="text-sm text-aurora-text-secondary">
            Save multimodal routes, manage budgets, customize day-by-day itineraries, and get
            multilingual AI guidance.
          </p>
        </div>
        <p className="relative z-10 text-xs text-aurora-text-muted">
          Data minimization & user ownership built in.
        </p>
      </div>

      <div className="flex items-center justify-center p-4 sm:p-8">
        <Card elevated className="w-full max-w-md p-6 sm:p-8 space-y-6">
          <div className="lg:hidden">
            <BrandLogo size="md" showTagline />
          </div>
          <div>
            <h2 className="font-heading font-bold text-2xl">Create your account</h2>
            <p className="text-sm text-aurora-text-secondary mt-1">
              Start saving trips and personalized preferences.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <InputField
              label="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Karthika S"
              leftIcon={<User className="h-4 w-4" />}
            />
            <InputField
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              leftIcon={<Mail className="h-4 w-4" />}
            />
            <InputField
              label="Password"
              type={showPwd ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              leftIcon={<Lock className="h-4 w-4" />}
              rightSlot={
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPwd((v) => !v)}
                  className="p-2 text-aurora-text-muted"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
            <InputField
              label="Confirm Password"
              type={showPwd ? "text" : "password"}
              required
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              placeholder="Repeat password"
              leftIcon={<Lock className="h-4 w-4" />}
            />

            <label className="flex items-start gap-2.5 text-xs text-aurora-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#4169FF]"
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" className="text-aurora-text-link underline">
                  Terms & Conditions
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="text-aurora-text-link underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-md bg-aurora-status-error/15 border border-aurora-status-error/40 text-xs text-aurora-status-error"
              >
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Create Account
            </Button>
          </form>

          <p className="text-center text-xs text-aurora-text-secondary">
            Already have an account?{" "}
            <Link href="/login" className="text-aurora-text-link font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
