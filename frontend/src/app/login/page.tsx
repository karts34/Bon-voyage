"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/Input";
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
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-x-hidden bg-[#05091B] px-4 py-7 sm:px-6 sm:py-10">
      <div className="absolute inset-0 -z-20">
        <Image
          src="/images/backgrounds/login-background-desktop.webp"
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="hidden object-cover object-center md:block"
        />
        <Image
          src="/images/backgrounds/login-background-mobile.webp"
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center md:hidden"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(5,9,27,.18)_0%,rgba(5,9,27,.32)_46%,rgba(5,9,27,.62)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(5,9,27,.04)_0%,rgba(5,9,27,.54)_100%)]"
      />

      <section className="mx-auto flex w-full max-w-[560px] flex-col items-center motion-safe:animate-[auth-enter_.42s_ease-out_both]">
        <div className="mb-2 drop-shadow-[0_0_20px_rgba(65,105,255,.28)]">
          <BrandLogo size="lg" href="" />
        </div>
        <h1 className="text-center font-heading text-[30px] font-extrabold leading-tight text-[#F7F8FF] sm:text-[38px]">
          Welcome Back
        </h1>
        <p className="mt-1 text-center text-[15px] text-[#C1CCE5] sm:text-[17px]">
          Sign in to continue your journeys.
        </p>

        <div className="mt-5 w-full rounded-[26px] border border-[#536DFF] bg-[#101D3B]/90 p-5 shadow-[0_0_28px_rgba(65,105,255,.2),0_18px_52px_rgba(5,9,27,.46)] backdrop-blur-xl sm:mt-7 sm:p-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            <InputField
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="traveler@bonvoyage.in"
              leftIcon={<Mail className="h-[18px] w-[18px] text-[#35D5F2]" />}
              className="min-h-[54px] rounded-[18px] border-[#1B2C50] bg-[#111F40]/90 text-[15px] focus:border-[#536DFF] focus:ring-1 focus:ring-[#536DFF]/60"
            />

            <InputField
              label="Password"
              type={showPwd ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              leftIcon={<Lock className="h-[18px] w-[18px] text-[#35D5F2]" />}
              rightSlot={
                <button
                  type="button"
                  aria-label={showPwd ? "Hide password" : "Show password"}
                  onClick={() => setShowPwd((visible) => !visible)}
                  className="rounded p-1 text-[#C1CCE5] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#54E8FF]"
                >
                  {showPwd ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              }
              className="min-h-[54px] rounded-[18px] border-[#1B2C50] bg-[#111F40]/90 text-[15px] focus:border-[#536DFF] focus:ring-1 focus:ring-[#536DFF]/60"
            />

            <div className="flex min-h-11 items-center justify-between gap-2 text-[13px] font-semibold sm:text-sm">
              <button
                type="button"
                onClick={() => {
                  setEmail("traveler@bonvoyage.in");
                  setPassword("Traveler@BonVoyage2026!");
                }}
                className="min-h-11 rounded px-1 text-left text-[#35D5F2] transition-colors hover:text-[#54E8FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#54E8FF]"
              >
                Use Demo Traveller
              </button>
              <Link
                href="/forgot-password"
                className="min-h-11 rounded px-1 text-right leading-[44px] text-[#8FCBFF] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#54E8FF]"
              >
                Forgot Password?
              </Link>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#FF647C]/40 bg-[#FF647C]/10 p-3 text-sm text-[#FF9AAA]"
              >
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full min-h-[56px] rounded-[16px] text-base font-bold">
              Login
            </Button>
          </form>

          <div className="mt-3">
            <Button
              type="button"
              variant="secondary"
              leftIcon={<Compass className="h-5 w-5 text-[#35D5F2]" />}
              className="w-full min-h-[54px] rounded-[16px] border-[#536DFF] bg-transparent text-[15px] font-bold hover:bg-[#15264A]/70"
              onClick={() => router.push("/")}
            >
              Continue as Guest
            </Button>
          </div>

          <p className="mt-5 flex flex-wrap items-center justify-center gap-x-1 text-center text-sm text-[#C1CCE5] sm:text-base">
            <span>New to BON VOYAGE?</span>
            <Link
              href="/register"
              className="min-h-10 rounded px-1 py-2 font-bold text-[#35D5F2] transition-colors hover:text-[#54E8FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#54E8FF]"
            >
              Sign Up
            </Link>
          </p>
        </div>
      </section>
      <style jsx global>{`
        @keyframes auth-enter {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
        }
      `}</style>
    </main>
  );
}
