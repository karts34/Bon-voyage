"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
import { Badge, Card } from "@/components/ui/Surface";
import { apiRequest } from "@/lib/api";
import { AuthUser, useApp } from "@/stores/app-provider";

export default function LoginPage() {
  const router = useRouter();
  const { loginWithToken, pushToast } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiRequest<{ access_token: string; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      loginWithToken(res.access_token, res.user);
      pushToast({ title: `Welcome back, ${res.user.full_name}`, variant: "success" });
      router.push(res.user.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError((err as Error).message || "Sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-aurora-bg-main">
      {/* Left Cinematic Branding Panel */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 bg-aurora-hero overflow-hidden border-r border-aurora-border-default">
        <Image
          src="/images/transport/train.jpg"
          alt="Midnight Aurora twilight express train"
          fill
          className="object-cover opacity-35"
        />
        <div className="relative z-10">
          <BrandLogo size="lg" showTagline />
        </div>
        <div className="relative z-10 space-y-4 max-w-md">
          <Badge tone="info">All Transport. All Prices. One AI.</Badge>
          <h1 className="font-heading font-extrabold text-4xl leading-tight">
            One Journey. Every Possibility.
          </h1>
          <p className="text-sm text-aurora-text-secondary">
            Sign in to sync saved trips, multimodal routes, personalized budget plans, and AI
            conversations across devices.
          </p>
        </div>
        <p className="relative z-10 text-xs text-aurora-text-muted">
          Secure JWT + Firebase-ready authentication.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center p-4 sm:p-8">
        <Card elevated className="w-full max-w-md p-6 sm:p-8 space-y-6">
          <div className="lg:hidden">
            <BrandLogo size="md" showTagline />
          </div>
          <div>
            <h2 className="font-heading font-bold text-2xl">Welcome Back</h2>
            <p className="text-sm text-aurora-text-secondary mt-1">
              Sign in to continue your journey.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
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
              placeholder="Enter your password"
              leftIcon={<Lock className="h-4 w-4" />}
              rightSlot={
                <button
                  type="button"
                  aria-label={showPwd ? "Hide password" : "Show password"}
                  onClick={() => setShowPwd((v) => !v)}
                  className="p-2 text-aurora-text-muted hover:text-aurora-text-primary"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-aurora-text-secondary cursor-pointer">
                <input type="checkbox" defaultChecked className="h-4 w-4 accent-[#4169FF]" />
                <span>Remember me</span>
              </label>
              <Link href="/forgot-password" className="text-aurora-text-link hover:underline">
                Forgot password?
              </Link>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmail("traveler@bonvoyage.in");
                setPassword("Traveler@BonVoyage2026!");
              }}
              className="text-xs text-aurora-accent-cyan hover:underline"
            >
              Fill Demo Traveler Credentials
            </button>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-md bg-aurora-status-error/15 border border-aurora-status-error/40 text-xs text-aurora-status-error"
              >
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Login
            </Button>
          </form>

          <div className="pt-2 border-t border-aurora-border-default space-y-3">
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() =>
                pushToast({
                  title: "Google / Firebase Auth Not Configured",
                  description:
                    "Set NEXT_PUBLIC_FIREBASE_* and FIREBASE_* env keys to enable Google Sign-In.",
                  variant: "info",
                })
              }
            >
              Continue with Google (Requires Firebase Config)
            </Button>
            <p className="text-center text-xs text-aurora-text-secondary">
              New to BON VOYAGE?{" "}
              <Link href="/register" className="text-aurora-text-link font-medium hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
