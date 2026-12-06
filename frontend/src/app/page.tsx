"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Compass,
  Globe2,
  Heart,
  Languages,
  Map,
  Scale,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { JourneySearchPanel } from "@/components/transport/JourneySearchPanel";
import { Button } from "@/components/ui/Button";
import { Badge, Card, DataStatusBadge, GlassPanel } from "@/components/ui/Surface";
import { useApp } from "@/stores/app-provider";
import { apiRequest } from "@/lib/api";

const TRANSPORT_MODES_PREVIEW = [
  { name: "Passenger Trains", desc: "Rail corridors & express options", img: "/images/transport/train.webp", mode: "train" },
  { name: "Intercity Buses", desc: "State & luxury sleeper coaches", img: "/images/transport/bus.webp", mode: "bus" },
  { name: "Flights", desc: "Domestic air & connection checks", img: "/images/transport/flight.webp", mode: "flight" },
  { name: "Urban Metro", desc: "First & last-mile city rail", img: "/images/transport/metro.webp", mode: "metro" },
  { name: "Cars & Taxis", desc: "Door-to-door flexible travel", img: "/images/transport/car.webp", mode: "car" },
  { name: "Motorcycles", desc: "Scenic two-wheeler touring", img: "/images/transport/bike.webp", mode: "bike" },
];

const FEATURED_DESTINATIONS = [
  { slug: "ooty", title: "Ooty", state: "Tamil Nadu", tag: "Nilgiri Hills", img: "/images/destinations/ooty.webp" },
  { slug: "chennai", title: "Chennai", state: "Tamil Nadu", tag: "Coastal City", img: "/images/destinations/chennai.webp" },
  { slug: "kodaikanal", title: "Kodaikanal", state: "Tamil Nadu", tag: "Pine & Lakes", img: "/images/destinations/kodaikanal.webp" },
  { slug: "madurai", title: "Madurai", state: "Tamil Nadu", tag: "Temple Heritage", img: "/images/destinations/madurai.webp" },
  { slug: "coimbatore", title: "Coimbatore", state: "Tamil Nadu", tag: "Western Ghats", img: "/images/destinations/coimbatore.webp" },
  { slug: "mysuru", title: "Mysuru", state: "Karnataka", tag: "Royal Palaces", img: "/images/destinations/mysuru.webp" },
  { slug: "bengaluru", title: "Bengaluru", state: "Karnataka", tag: "Metro & Parks", img: "/images/destinations/bengaluru.webp" },
  { slug: "goa", title: "Goa", state: "Goa", tag: "Twilight Beaches", img: "/images/destinations/goa.webp" },
  { slug: "kerala", title: "Kerala", state: "Kerala", tag: "Backwaters", img: "/images/destinations/kerala.webp" },
];

const ALL_MODULES = [
  { title: "Smart Journey Search", desc: "Unified source, destination, passenger & budget inputs.", href: "/search", icon: Compass },
  { title: "Multi-Transport Comparison", desc: "Compare Train, Bus, Flight, Metro, Taxi, Car & Bike side by side.", href: "/compare", icon: Scale },
  { title: "AI Travel Assistant", desc: "Grounded travel recommendations in English, Tamil & Hindi.", href: "/ai-assistant", icon: Sparkles },
  { title: "Multimodal Route Planner", desc: "Train + Metro, Bus + Auto, and door-to-door transfer validation.", href: "/route-planner", icon: Map },
  { title: "Smart Budget Optimizer", desc: "Interactive expense sliders with actual vs estimated clarity.", href: "/budget-optimizer", icon: Wallet },
  { title: "Live Travel Intelligence", desc: "Honest provider status, timestamps & integration readiness.", href: "/live-status", icon: Activity },
  { title: "AI Tourist Guide", desc: "Curated attractions, timings guidance & local food highlights.", href: "/tourist-guide", icon: Globe2 },
  { title: "Accommodation Discovery", desc: "Budget, boutique & luxury stay comparison with provider redirects.", href: "/accommodation", icon: BedDouble },
  { title: "AI Itinerary Generator", desc: "Editable day-by-day plans with printable & offline support.", href: "/itinerary", icon: CalendarDays },
  { title: "Multilingual Experience", desc: "Interface and AI support across English, Tamil & Hindi.", href: "/settings/language", icon: Languages },
  { title: "Authorized Booking Handoff", desc: "Transparent external provider redirects without fake ticketing.", href: "/booking-summary", icon: ShieldCheck },
  { title: "Personal Dashboard", desc: "Saved trips, recent searches, favourites & reminders.", href: "/dashboard", icon: CheckCircle2 },
];

const TRAVEL_TOOLS = [
  { title: "Compare", description: "Compare train, bus, flight and more.", href: "/compare", image: "/images/transport/train.webp", icon: Scale },
  { title: "Routes", description: "Find connected multimodal routes.", href: "/route-planner", image: "/images/onboarding/onboarding-routes.webp", icon: Map },
  { title: "AI Guide", description: "Plan with multilingual travel insights.", href: "/ai-assistant", image: "/images/onboarding/onboarding-ai.webp", icon: Sparkles },
  { title: "Budget", description: "Plan and optimize your trip budget.", href: "/budget-optimizer", image: "/images/hotels/hotel-budget.webp", icon: Wallet },
  { title: "Guide", description: "Explore local places and attractions.", href: "/tourist-guide", image: "/images/attractions/kapaleeshwarar.webp", icon: Globe2 },
  { title: "Hotels", description: "Discover stays for your journey.", href: "/accommodation", image: "/images/hotels/hotel-premium.webp", icon: BedDouble },
  { title: "Itinerary", description: "Build a personal day-by-day plan.", href: "/itinerary", image: "/images/onboarding/onboarding-explore.webp", icon: CalendarDays },
  { title: "Live Status", description: "Check available travel updates.", href: "/live-status", image: "/images/transport/flight.webp", icon: Activity },
];

export default function HomePage() {
  const { user, t, pushToast } = useApp();

  const handleToggleFav = async (e: React.MouseEvent, slug: string, title: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      pushToast({
        title: "Sign in to save favourites",
        description: `Create or sign in to save ${title} to your Favourites.`,
        variant: "info",
      });
      return;
    }
    try {
      await apiRequest(`/favourites/${slug}`, { method: "POST" });
      pushToast({ title: `${title} saved to Favourites`, variant: "success" });
    } catch {
      pushToast({ title: "Could not save favourite", variant: "error" });
    }
  };

  return (
    <AppShell>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-aurora-hero border-b border-aurora-border-default">
        <div className="aurora-ambient-orb absolute -top-24 -left-24 h-96 w-96 rounded-full" />
        <div className="aurora-ambient-orb absolute -bottom-24 right-0 h-96 w-96 rounded-full" />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-12 lg:py-16 relative z-10 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <Badge tone="info">AI-Powered Travel Intelligence</Badge>
              <h1 className="font-heading font-extrabold text-3xl sm:text-5xl lg:text-[58px] leading-[1.06] tracking-tight">
                <span className="block text-aurora-text-primary">One Journey.</span>
                <span
                  className="block bg-clip-text text-transparent"
                  style={{
                    backgroundImage: "linear-gradient(95deg, #54E8FF 0%, #4169FF 50%, #A16BFF 100%)",
                  }}
                >
                  Every Possibility.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-aurora-text-secondary max-w-xl leading-relaxed">
                {t("hero_subtitle")}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/compare?from=salem&to=chennai">
                  <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Explore Salem → Chennai Demo
                  </Button>
                </Link>
                <Link href="/onboarding">
                  <Button variant="secondary" size="lg">
                    Take Guided Tour
                  </Button>
                </Link>
              </div>
              <p className="text-xs text-aurora-text-muted">
                {t("demo_notice")}
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden aspect-video bg-aurora-bg-main">
                <Image
                  src="/images/hero/hero-transport-desktop.webp"
                  alt="BON VOYAGE multimodal train, intercity bus, SUV and airplane hero landscape"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                {/* Soft edge blending into midnight navy background */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "radial-gradient(ellipse at center, transparent 45%, rgba(5, 9, 27, 0.72) 85%, #05091B 100%)",
                  }}
                />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-aurora-text-primary bg-aurora-bg-main/80 backdrop-blur-md px-3 py-1.5 rounded-sm border border-aurora-border-default">
                    India-First Multimodal Network · 11 Curated Destinations
                  </span>
                  <DataStatusBadge status="DEMONSTRATION" />
                </div>
              </div>
            </div>
          </div>

          {/* UNIVERSAL JOURNEY SEARCH PANEL */}
          <JourneySearchPanel />
        </div>
      </section>

      {/* SALEM -> CHENNAI ILLUSTRATIVE COMPARISON PREVIEW (Section 19) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="violet">Illustrative Comparison Preview</Badge>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
              Salem → Chennai Transport Comparison
            </h2>
            <p className="text-sm text-aurora-text-secondary mt-1">
              Side-by-side illustrative ranges, duration estimates, and schematic multimodal combos.
            </p>
          </div>
          <Link href="/compare?from=salem&to=chennai">
            <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Open Interactive Comparison
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { mode: "Train", price: "₹180 – ₹400", dur: "5 – 6 hours", tag: "Budget Friendly", tone: "success" as const, note: "Illustrative estimate" },
            { mode: "Bus", price: "₹350 – ₹800", dur: "5 – 7 hours", tag: "Flexible Options", tone: "info" as const, note: "Illustrative estimate" },
            { mode: "Car / Taxi", price: "₹2,500 – ₹4,000", dur: "4 – 5 hours", tag: "More Flexibility", tone: "violet" as const, note: "Door-to-door estimate" },
            { mode: "Flight", price: "Varies", dur: "Depends on Connections", tag: "Check Total Time", tone: "warning" as const, note: "No live schedule invented" },
          ].map((item) => (
            <Card key={item.mode} className="p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-bold text-lg">{item.mode}</h3>
                <Badge tone={item.tone}>{item.tag}</Badge>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-aurora-accent-cyan tabular-nums">
                  {item.price}
                </div>
                <div className="text-sm text-aurora-text-secondary tabular-nums">{item.dur}</div>
              </div>
              <div className="pt-3 border-t border-aurora-border-default flex items-center justify-between text-xs text-aurora-text-muted">
                <span>{item.note}</span>
                <DataStatusBadge status="DEMONSTRATION" />
              </div>
            </Card>
          ))}
        </div>

        <GlassPanel className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-aurora-accent-cyan shrink-0 mt-0.5" />
            <p className="text-sm text-aurora-text-secondary">
              <strong className="text-aurora-text-primary">AI Summary:</strong> The train is a
              budget-friendly option in this illustrative comparison, while a car or taxi offers
              greater flexibility. Schematic multimodal routes include Train + Metro, Bus + Auto,
              and Train + Taxi.
            </p>
          </div>
          <Link href="/route-planner?from=salem&to=chennai" className="shrink-0">
            <Button size="sm" variant="cyan">View Multimodal Routes</Button>
          </Link>
        </GlassPanel>
      </section>

      {/* ALL TRANSPORT MODES VISUAL STRIP */}
      <section className="bg-aurora-bg-section border-y border-aurora-border-default py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-6">
          <div>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl">
              Every Mode in One Interface
            </h2>
            <p className="text-sm text-aurora-text-secondary mt-1">
              Intercity rail, express coaches, domestic flights, urban metro, cabs, and two-wheelers.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TRANSPORT_MODES_PREVIEW.map((m) => (
              <Link
                key={m.mode}
                href={`/compare?from=salem&to=chennai&mode=${m.mode}`}
                className="group rounded-lg overflow-hidden bg-aurora-bg-card border border-aurora-border-default hover:border-aurora-border-active transition-all"
              >
                <div className="relative h-44 w-full overflow-hidden">
                  <Image
                    src={m.img}
                    alt={m.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-aurora-bg-main via-aurora-bg-main/20 to-transparent" />
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-heading font-bold text-base text-aurora-text-primary">
                      {m.name}
                    </h3>
                    <p className="text-xs text-aurora-text-muted mt-0.5">{m.desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-aurora-accent-cyan group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* AI, ROUTE PLANNER, BUDGET & TOURIST GUIDE PREVIEWS */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-14 space-y-6">
        <div>
          <Badge tone="info">Intelligent Planning Ecosystem</Badge>
          <h2 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
            AI Assistant, Multimodal Routes, Budget & Guide
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassPanel className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Badge tone="violet">AI Travel Assistant</Badge>
              <h3 className="font-heading font-bold text-lg">&ldquo;Where would you like to go?&rdquo;</h3>
              <p className="text-xs text-aurora-text-secondary">
                Ask in English, Tamil, or Hindi to compare modes, build 3-day budgets, and extract
                grounded transport cards.
              </p>
            </div>
            <Link href="/ai-assistant">
              <Button size="sm" className="w-full" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Open AI Chat
              </Button>
            </Link>
          </GlassPanel>

          <GlassPanel className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Badge tone="info">Multimodal Routes</Badge>
              <h3 className="font-heading font-bold text-lg">Train + Metro · Bus + Auto</h3>
              <p className="text-xs text-aurora-text-secondary">
                Door-to-door segments with dark interactive route canvas, transfer buffers, and
                first/last-mile validation.
              </p>
            </div>
            <Link href="/route-planner?from=salem&to=chennai">
              <Button size="sm" variant="secondary" className="w-full" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Plan Multimodal Route
              </Button>
            </Link>
          </GlassPanel>

          <GlassPanel className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Badge tone="success">Smart Budget Optimizer</Badge>
              <h3 className="font-heading font-bold text-lg tabular-nums">
                Budget ₹8,000 · Est. ₹7,400
              </h3>
              <p className="text-xs text-aurora-text-secondary">
                Interactive expense sliders across transport, stays, food, and sightseeing with ₹600
                remaining indicator.
              </p>
            </div>
            <Link href="/budget-optimizer">
              <Button size="sm" variant="secondary" className="w-full" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Optimize Budget
              </Button>
            </Link>
          </GlassPanel>

          <GlassPanel className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Badge tone="violet">AI Tourist Guide</Badge>
              <h3 className="font-heading font-bold text-lg">11 Curated India Guides</h3>
              <p className="text-xs text-aurora-text-secondary">
                Discover landmarks, local dishes, nearby transit, and add stops straight to your
                day-by-day itinerary.
              </p>
            </div>
            <Link href="/tourist-guide?destination=chennai">
              <Button size="sm" variant="secondary" className="w-full" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Explore Guide
              </Button>
            </Link>
          </GlassPanel>
        </div>
      </section>

      {/* TRAVEL INTELLIGENCE TOOLS */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div>
          <Badge tone="info">Plan with confidence</Badge>
          <h2 className="font-heading font-bold text-2xl sm:text-3xl mt-2">Travel Intelligence <span className="text-aurora-accent-cyan">Tools</span></h2>
          <p className="text-sm text-aurora-text-secondary mt-1">Everything you need to shape a smoother journey.</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {TRAVEL_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link key={tool.title} href={tool.href} className="group relative isolate min-h-[246px] sm:min-h-[280px] overflow-hidden rounded-2xl border border-[#536DFF]/70 bg-[#101D3B] shadow-[0_0_18px_rgba(65,105,255,.12)] transition duration-300 hover:-translate-y-1 hover:border-[#54E8FF] hover:shadow-[0_0_26px_rgba(53,213,242,.24)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#54E8FF]">
                <Image src={tool.image} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw" className="z-0 object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#05091B] via-[#08112c]/55 to-[#08112c]/5" />
                <div className="absolute inset-0 z-20 flex flex-col justify-end p-3 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 sm:gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#54E8FF]/70 bg-gradient-to-br from-[#4169FF]/90 to-[#7955FF]/90 text-white shadow-[0_0_18px_rgba(83,109,255,.36)]"><Icon className="h-5 w-5" /></span>
                    <h3 className="font-heading text-base font-extrabold text-white drop-shadow sm:text-xl">{tool.title}</h3>
                  </div>
                  <p className="max-w-[90%] text-xs leading-relaxed text-[#E0E9FF] sm:text-sm">{tool.description}</p>
                  <span aria-hidden="true" className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#54E8FF]/80 bg-[#07122F]/80 text-white transition group-hover:bg-[#4169FF] sm:bottom-5 sm:right-5"><ArrowUpRight className="h-4 w-4" /></span>
                  <span className="sr-only">Open {tool.title}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 12 CORE MODULES BENTO GRID */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div>
          <h2 className="font-heading font-bold text-2xl sm:text-3xl">
            12 Integrated Travel Intelligence Modules
          </h2>
          <p className="text-sm text-aurora-text-secondary mt-1">
            Connected end-to-end across discovery, comparison, routing, budgeting, and trips.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {ALL_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.title}
                href={mod.href}
                className="rounded-lg bg-aurora-card p-5 border border-aurora-border-default hover:border-aurora-border-active transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="h-10 w-10 rounded-md bg-aurora-bg-elevated border border-aurora-border-active/40 flex items-center justify-center text-aurora-accent-cyan">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-heading font-bold text-base text-aurora-text-primary">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-aurora-text-secondary leading-relaxed">{mod.desc}</p>
                </div>
                <span className="text-xs font-medium text-aurora-text-link inline-flex items-center gap-1">
                  Open module <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* POPULAR INDIAN DESTINATIONS */}
      <section className="bg-aurora-bg-secondary border-t border-aurora-border-default py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl">
                Curated India Destinations
              </h2>
              <p className="text-sm text-aurora-text-secondary mt-1">
                Explore hill stations, coastal metros, heritage capitals, and backwaters.
              </p>
            </div>
            <Link href="/explore">
              <Button variant="secondary" size="sm">View All 11 Destinations</Button>
            </Link>
          </div>
          <div className="flex md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-x-auto pb-2 md:overflow-visible">
            {FEATURED_DESTINATIONS.map((d) => (
              <Link
                key={d.slug}
                href={`/tourist-guide?destination=${d.slug}`}
                className="group relative rounded-xl overflow-hidden border border-aurora-border-default hover:border-aurora-border-active h-56 min-w-[260px] md:min-w-0 shrink-0"
              >
                <Image
                  src={d.img}
                  alt={d.title}
                  fill
                  sizes="(max-width: 640px) 260px, 25vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-aurora-bg-main via-aurora-bg-main/30 to-transparent" />
                <button
                  type="button"
                  aria-label={`Save ${d.title} to favourites`}
                  onClick={(e) => handleToggleFav(e, d.slug, d.title)}
                  className="absolute top-3 right-3 h-9 w-9 rounded-full bg-aurora-bg-main/75 border border-aurora-border-default hover:border-aurora-accent-cyan flex items-center justify-center text-aurora-text-secondary hover:text-aurora-accent-cyan"
                >
                  <Heart className="h-4 w-4" />
                </button>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div>
                    <Badge tone="info" className="mb-1.5">{d.tag}</Badge>
                    <h3 className="font-heading font-bold text-xl text-aurora-text-primary">
                      {d.title}
                    </h3>
                    <span className="text-xs text-aurora-text-secondary">{d.state}</span>
                  </div>
                  <span className="text-xs font-medium text-aurora-accent-cyan inline-flex items-center gap-1">
                    Explore <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW BON VOYAGE WORKS & WHY BON VOYAGE / FAQ */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 space-y-12">
        <div className="space-y-6">
          <div>
            <Badge tone="info">How It Works</Badge>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl mt-2">
              One Search. Smarter Decisions.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: "01",
                title: "Search Once",
                desc: "Enter origin, destination, dates, passengers, and budget across all transport modes.",
              },
              {
                step: "02",
                title: "Compare & Optimize",
                desc: "Evaluate deterministic scores for cost, duration, convenience, transfers, and multimodal combos.",
              },
              {
                step: "03",
                title: "Plan & Book Transparently",
                desc: "Generate editable day-by-day itineraries, optimize budgets, and hand off safely to authorized booking sites.",
              },
            ].map((item) => (
              <Card key={item.step} className="p-6 space-y-2.5">
                <span className="text-xs font-bold text-aurora-accent-cyan tabular-nums">
                  STEP {item.step}
                </span>
                <h3 className="font-heading font-bold text-lg">{item.title}</h3>
                <p className="text-sm text-aurora-text-secondary leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <GlassPanel className="p-6 space-y-3">
            <h2 className="font-heading font-bold text-xl">Why BON VOYAGE</h2>
            <ul className="space-y-2 text-sm text-aurora-text-secondary list-disc pl-5">
              <li>Eliminates juggling separate rail, bus, flight, cab, and hotel apps.</li>
              <li>Clearly distinguishes demonstration/estimated fares from live verified partner data.</li>
              <li>Supports English, Tamil (தமிழ்), and Hindi (हिन्दी) with localized formatting.</li>
            </ul>
          </GlassPanel>
          <Card className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-xl">Quick FAQ</h2>
              <Link href="/faq" className="text-xs text-aurora-text-link hover:underline">
                View all FAQs →
              </Link>
            </div>
            <div className="space-y-2.5 text-sm">
              <div>
                <p className="font-semibold text-aurora-text-primary">Does BON VOYAGE issue tickets directly?</p>
                <p className="text-xs text-aurora-text-secondary">
                  No—bookings redirect to authorized partner portals with a clear summary first.
                </p>
              </div>
              <div>
                <p className="font-semibold text-aurora-text-primary">Can I search without signing up?</p>
                <p className="text-xs text-aurora-text-secondary">
                  Yes! Guest search, comparison, routing, and AI guidance work without registration.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </AppShell>
  );
}
