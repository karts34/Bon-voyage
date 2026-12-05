"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BedDouble,
  Bell,
  Bookmark,
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  Home,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ToastViewport } from "@/components/ui/Surface";
import { OfflineNotice } from "@/components/ui/SystemStates";
import { LOCALE_LABELS, SupportedLocale } from "@/lib/i18n";
import { useApp } from "@/stores/app-provider";

const TOP_LINKS = [
  { href: "/", key: "nav_home" },
  { href: "/explore", key: "nav_explore" },
  { href: "/compare", key: "nav_compare" },
  { href: "/route-planner", key: "nav_routes" },
  { href: "/ai-assistant", key: "nav_ai" },
  { href: "/my-trips", key: "nav_trips" },
];

const SIDEBAR_SECTIONS = [
  {
    title: "Overview & Search",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/search", label: "Journey Search", icon: Compass },
      { href: "/compare", label: "Compare Transport", icon: Scale },
      { href: "/route-planner", label: "Route Planner", icon: Map },
    ],
  },
  {
    title: "AI & Planning",
    items: [
      { href: "/ai-assistant", label: "AI Assistant", icon: Sparkles },
      { href: "/budget-optimizer", label: "Budget Optimizer", icon: Wallet },
      { href: "/tourist-guide", label: "Tourist Guide", icon: Globe },
      { href: "/accommodation", label: "Accommodation", icon: BedDouble },
      { href: "/itinerary", label: "Itinerary Planner", icon: CalendarDays },
      { href: "/live-status", label: "Live Travel Intelligence", icon: Activity },
    ],
  },
  {
    title: "Personal",
    items: [
      { href: "/my-trips", label: "My Trips", icon: Briefcase },
      { href: "/saved-routes", label: "Saved Routes", icon: Bookmark },
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/profile", label: "Profile", icon: User },
      { href: "/settings/preferences", label: "Settings", icon: Settings },
    ],
  },
];

export function AppShell({
  children,
  showSidebar = false,
}: {
  children: React.ReactNode;
  showSidebar?: boolean;
}) {
  const pathname = usePathname();
  const { user, locale, setLocale, t, isOnline, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-aurora-bg-main text-aurora-text-primary overflow-x-hidden">
      {/* Desktop & Mobile Top Header */}
      <header className="sticky top-0 z-40 border-b border-aurora-border-default bg-aurora-bg-secondary/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo href="/" />
          </div>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {TOP_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    active
                      ? "bg-aurora-bg-elevated text-aurora-accent-cyan border border-aurora-border-active/40"
                      : "text-aurora-text-secondary hover:text-aurora-text-primary hover:bg-aurora-bg-card/60"
                  }`}
                >
                  {t(item.key)}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <label className="sr-only" htmlFor="header-lang-select">
              Select Language
            </label>
            <div className="hidden sm:flex items-center gap-1.5 bg-aurora-bg-input border border-aurora-border-default rounded-md px-2.5 h-10">
              <Globe className="h-3.5 w-3.5 text-aurora-accent-cyan" />
              <select
                id="header-lang-select"
                value={locale}
                onChange={(e) => setLocale(e.target.value as SupportedLocale)}
                className="bg-transparent text-xs font-medium text-aurora-text-primary outline-none cursor-pointer"
              >
                {Object.entries(LOCALE_LABELS).map(([code, label]) => (
                  <option key={code} value={code} className="bg-aurora-bg-secondary">
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/notifications"
                  aria-label="Notifications"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md bg-aurora-bg-card border border-aurora-border-default hover:border-aurora-border-hover text-aurora-text-secondary hover:text-aurora-text-primary"
                >
                  <Bell className="h-4 w-4" />
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    className="hidden md:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-md bg-aurora-accent-violet/20 border border-aurora-accent-violet/40 text-xs font-medium text-aurora-accent-purpleGlow"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="hidden sm:inline-flex items-center gap-2 px-3 min-h-[40px] rounded-md bg-aurora-bg-elevated border border-aurora-border-default text-xs font-medium text-aurora-text-primary hover:border-aurora-border-active"
                >
                  <User className="h-3.5 w-3.5 text-aurora-accent-cyan" />
                  <span className="max-w-[110px] truncate">{user.full_name}</span>
                </Link>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 min-h-[40px] inline-flex items-center rounded-md text-sm font-medium text-aurora-text-secondary hover:text-aurora-text-primary"
                >
                  {t("nav_login")}
                </Link>
                <Link
                  href="/register"
                  className="px-4 min-h-[40px] inline-flex items-center rounded-md text-sm font-medium bg-aurora-primary text-aurora-text-primary shadow-aurora-glow hover:brightness-110"
                >
                  {t("nav_get_started")}
                </Link>
              </div>
            )}

            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md bg-aurora-bg-card border border-aurora-border-default text-aurora-text-primary"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-aurora-border-default bg-aurora-bg-secondary px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {TOP_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-3 rounded-md bg-aurora-bg-card border border-aurora-border-default flex items-center text-sm font-medium text-aurora-text-primary"
                >
                  {t(item.key)}
                </Link>
              ))}
              <Link
                href="/tourist-guide"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] px-3 rounded-md bg-aurora-bg-card border border-aurora-border-default flex items-center text-sm font-medium"
              >
                Tourist Guide
              </Link>
              <Link
                href="/budget-optimizer"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] px-3 rounded-md bg-aurora-bg-card border border-aurora-border-default flex items-center text-sm font-medium"
              >
                Budget Optimizer
              </Link>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-aurora-border-default">
              <select
                aria-label="Mobile Language Selector"
                value={locale}
                onChange={(e) => setLocale(e.target.value as SupportedLocale)}
                className="min-h-[44px] bg-aurora-bg-input border border-aurora-border-default rounded-md px-3 text-sm"
              >
                {Object.entries(LOCALE_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] px-4 rounded-md bg-aurora-status-error/15 text-aurora-status-error text-sm font-medium"
                >
                  Logout
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-4 inline-flex items-center rounded-md bg-aurora-primary text-sm font-medium"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {!isOnline && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-4">
          <OfflineNotice />
        </div>
      )}

      {/* Main Content + Optional Collapsible Sidebar */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        {showSidebar && (
          <aside
            aria-label="Application Sidebar"
            className={`hidden lg:flex flex-col shrink-0 border-r border-aurora-border-default bg-aurora-bg-sidebar p-3 transition-all duration-200 ${
              sidebarCollapsed ? "w-[76px]" : "w-[252px]"
            }`}
          >
            <div className="flex items-center justify-between px-1.5 pb-3 mb-2 border-b border-aurora-border-default">
              {!sidebarCollapsed && <BrandLogo compact />}
              <button
                type="button"
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="min-h-[36px] min-w-[36px] rounded-sm bg-aurora-bg-card border border-aurora-border-default hover:border-aurora-border-active flex items-center justify-center text-aurora-text-secondary mx-auto"
              >
                {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto">
              {SIDEBAR_SECTIONS.map((sec) => (
                <div key={sec.title} className="space-y-1">
                  {!sidebarCollapsed && (
                    <div className="px-3 text-[11px] uppercase tracking-wider font-semibold text-aurora-text-muted">
                      {sec.title}
                    </div>
                  )}
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href || pathname.startsWith(item.href + "/");
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`flex items-center ${
                          sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-3"
                        } min-h-[42px] rounded-md text-sm font-medium transition-all ${
                          active
                            ? "bg-aurora-primary text-aurora-text-primary shadow-aurora-sm border border-aurora-border-active/60"
                            : "text-aurora-text-secondary hover:text-aurora-text-primary hover:bg-aurora-bg-card/60 border border-transparent"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>

            {user && (
              <button
                type="button"
                onClick={logout}
                title={sidebarCollapsed ? "Logout" : undefined}
                className={`mt-4 flex items-center ${
                  sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-3"
                } min-h-[42px] rounded-md text-sm font-medium text-aurora-status-error hover:bg-aurora-status-error/15 border border-transparent transition-colors`}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>Logout</span>}
              </button>
            )}
          </aside>
        )}

        <main className="flex-1 min-w-0 pb-24 md:pb-10">{children}</main>
      </div>

      {/* Footer */}
      <footer className="border-t border-aurora-border-default bg-aurora-bg-secondary py-10 px-4 sm:px-6 mb-16 md:mb-0">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <BrandLogo size="md" showTagline />
            <p className="text-xs text-aurora-text-muted leading-relaxed">
              All Transport. All Prices. One AI. Unified multimodal travel intelligence built for
              India and future global corridors.
            </p>
          </div>
          <div>
            <h4 className="font-heading font-bold text-sm mb-3">Platform</h4>
            <ul className="space-y-2 text-xs text-aurora-text-secondary">
              <li><Link href="/search" className="hover:text-aurora-text-link">Smart Journey Search</Link></li>
              <li><Link href="/compare" className="hover:text-aurora-text-link">Transport Comparison</Link></li>
              <li><Link href="/route-planner" className="hover:text-aurora-text-link">Multimodal Route Planner</Link></li>
              <li><Link href="/budget-optimizer" className="hover:text-aurora-text-link">Budget Optimizer</Link></li>
              <li><Link href="/live-status" className="hover:text-aurora-text-link">Live Travel Intelligence</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading font-bold text-sm mb-3">Discovery</h4>
            <ul className="space-y-2 text-xs text-aurora-text-secondary">
              <li><Link href="/explore" className="hover:text-aurora-text-link">Explore Destinations</Link></li>
              <li><Link href="/tourist-guide" className="hover:text-aurora-text-link">AI Tourist Guide</Link></li>
              <li><Link href="/accommodation" className="hover:text-aurora-text-link">Accommodation</Link></li>
              <li><Link href="/itinerary" className="hover:text-aurora-text-link">AI Itinerary Planner</Link></li>
              <li><Link href="/design-system" className="hover:text-aurora-text-link">UI Component Library</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading font-bold text-sm mb-3">Trust & Governance</h4>
            <ul className="space-y-2 text-xs text-aurora-text-secondary">
              <li><Link href="/about" className="hover:text-aurora-text-link">About BON VOYAGE</Link></li>
              <li><Link href="/help" className="hover:text-aurora-text-link">Help & Support</Link></li>
              <li><Link href="/faq" className="hover:text-aurora-text-link">FAQ</Link></li>
              <li><Link href="/privacy" className="hover:text-aurora-text-link">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-aurora-text-link">Terms & Conditions</Link></li>
              <li><Link href="/admin/login" className="hover:text-aurora-text-link">Admin Portal</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-[1440px] mx-auto mt-8 pt-6 border-t border-aurora-border-default flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-aurora-text-muted">
          <span>BON VOYAGE — One Journey. Every Possibility.</span>
          <span>Demonstration & estimated fares shown until live provider APIs are connected.</span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation: Home | Compare | AI | My Trips | Profile */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-aurora-bg-secondary/95 backdrop-blur-lg border-t border-aurora-border-default pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[11px] font-medium ${
              pathname === "/" ? "text-aurora-accent-cyan" : "text-aurora-text-muted"
            }`}
          >
            <Home className="h-5 w-5" />
            <span>Home</span>
          </Link>
          <Link
            href="/compare"
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[11px] font-medium ${
              pathname.startsWith("/compare") ? "text-aurora-accent-cyan" : "text-aurora-text-muted"
            }`}
          >
            <Scale className="h-5 w-5" />
            <span>Compare</span>
          </Link>
          <Link
            href="/ai-assistant"
            aria-label="AI Travel Assistant"
            className="flex flex-col items-center justify-center -mt-4"
          >
            <span className="h-12 w-12 rounded-full bg-aurora-primary border-2 border-aurora-accent-cyan/70 shadow-aurora-glow flex items-center justify-center text-aurora-text-primary">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-semibold text-aurora-accent-cyan mt-0.5">AI</span>
          </Link>
          <Link
            href="/my-trips"
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[11px] font-medium ${
              pathname.startsWith("/my-trips") ? "text-aurora-accent-cyan" : "text-aurora-text-muted"
            }`}
          >
            <Briefcase className="h-5 w-5" />
            <span>My Trips</span>
          </Link>
          <Link
            href={user ? "/profile" : "/login"}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[11px] font-medium ${
              pathname.startsWith("/profile") || pathname === "/login"
                ? "text-aurora-accent-cyan"
                : "text-aurora-text-muted"
            }`}
          >
            <User className="h-5 w-5" />
            <span>Profile</span>
          </Link>
        </div>
      </nav>

      <ToastViewport />
    </div>
  );
}
