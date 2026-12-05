"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  Check,
  Copy,
  History,
  Mic,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { SelectDropdown } from "@/components/ui/Input";
import { Badge, Card, DataStatusBadge, GlassPanel } from "@/components/ui/Surface";
import { apiRequest, formatINR } from "@/lib/api";
import { LOCALE_LABELS, SupportedLocale } from "@/lib/i18n";
import { useApp } from "@/stores/app-provider";

interface StructuredPayload {
  transport_comparison?: {
    mode: string;
    provider: string;
    service: string;
    price_range: string;
    duration: string;
    highlight: string;
    badges: string[];
    data_status: string;
  }[];
  budget_summary?: {
    total_budget_inr: number;
    estimated_total_inr: number;
    remaining_budget_inr: number;
    within_budget: boolean;
  };
  tourist_destinations?: {
    destination: string;
    slug: string;
    best_season: string;
    attractions: {
      name: string;
      category: string;
      duration_mins: number;
      entry_fee_note: string;
    }[];
  }[];
  itinerary?: {
    title: string;
    estimated_total_inr: number;
    days: { day_number: number; theme_title: string; estimated_daily_cost_inr: number }[];
  };
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  structured_payload?: StructuredPayload;
}

const SUGGESTED_PROMPTS = [
  "Compare train and bus prices from Salem to Chennai",
  "Plan my trip from Salem to Chennai within ₹5,000",
  "Plan a 3-day trip from Chennai to Ooty within ₹9000",
  "Can I combine train and metro from Salem to Chennai?",
  "Find tourist attractions near Madurai",
];

function AIAssistantContent() {
  const searchParams = useSearchParams();
  const { user, locale, setLocale, t, pushToast } = useApp();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(
    searchParams.get("conversation")
  );
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const cid = searchParams.get("conversation");
    if (!cid || !user) return;
    apiRequest<{
      id: string;
      messages: { id: string; role: "user" | "assistant"; content: string; structured_payload?: StructuredPayload }[];
    }>(`/ai/conversations/${cid}`)
      .then((res) => {
        setConversationId(res.id);
        setMessages(res.messages || []);
      })
      .catch(() => undefined);
  }, [searchParams, user]);

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      pushToast({ title: "Text-to-speech not supported in this browser", variant: "info" });
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/[*#]/g, ""));
    utter.lang = locale === "ta" ? "ta-IN" : locale === "hi" ? "hi-IN" : "en-IN";
    window.speechSynthesis.speak(utter);
  };

  const saveRecommendedJourney = async (serviceTitle: string, modeLabel: string) => {
    if (!user) {
      pushToast({ title: "Sign in to save recommended journeys", variant: "info" });
      return;
    }
    await apiRequest("/trips", {
      method: "POST",
      body: JSON.stringify({
        title: `AI Pick: ${serviceTitle}`,
        origin_slug: "salem",
        destination_slug: "chennai",
        departure_date: "2026-12-20",
        passengers: 1,
        status: "saved",
        estimated_total_inr: 0,
        selected_mode: modeLabel.toLowerCase(),
        notes: "Saved from BON VOYAGE AI Assistant",
      }),
    });
    pushToast({ title: "Saved journey to My Trips", variant: "success" });
  };

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: query,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const res = await apiRequest<{
        conversation_id: string;
        reply: string;
        structured_payload?: StructuredPayload;
      }>("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message: query,
          conversation_id: conversationId,
          language: locale,
        }),
      });
      setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          structured_payload: res.structured_payload,
        },
      ]);
    } catch (err) {
      pushToast({
        title: "AI Assistant Error",
        description: (err as Error).message,
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;

    if (!SpeechRecognition) {
      pushToast({
        title: "Voice Input Unavailable",
        description: "Your browser does not support Web Speech recognition.",
        variant: "info",
      });
      return;
    }
    const rec = new SpeechRecognition() as {
      lang: string;
      start: () => void;
      onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void;
    };
    rec.lang = locale === "ta" ? "ta-IN" : locale === "hi" ? "hi-IN" : "en-IN";
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) setInput(transcript);
    };
    rec.start();
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const retryLastPrompt = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) sendMessage(lastUser.content);
  };

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[calc(100vh-120px)]">
        {/* Conversation & Context Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-sm">AI Workspace</h2>
              <Link href="/ai-history" className="text-xs text-aurora-text-link inline-flex items-center gap-1">
                <History className="h-3.5 w-3.5" /> History
              </Link>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setMessages([]);
                setConversationId(null);
              }}
            >
              New Conversation
            </Button>
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => setMessages([])}
              >
                Clear Chat
              </Button>
            )}
            <SelectDropdown
              label="Response Language"
              value={locale}
              onChange={(v) => setLocale(v as SupportedLocale)}
              options={Object.entries(LOCALE_LABELS).map(([k, v]) => ({
                value: k,
                label: v,
              }))}
            />
          </Card>

          <Card className="p-4 space-y-2.5 hidden lg:block">
            <div className="text-xs font-semibold text-aurora-text-muted uppercase tracking-wider">
              Grounded AI Rules
            </div>
            <p className="text-xs text-aurora-text-secondary leading-relaxed">
              Responses are built strictly from retrieved transport records, deterministic ranking,
              and clearly labelled estimates—never invented live fares or schedules.
            </p>
          </Card>
        </aside>

        {/* Main Chat Area */}
        <div className="lg:col-span-6 flex flex-col rounded-xl bg-aurora-bg-secondary border border-aurora-border-default overflow-hidden">
          <div className="px-5 py-3.5 border-b border-aurora-border-default bg-aurora-bg-card/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-aurora-primary flex items-center justify-center shadow-aurora-glow">
                <Sparkles className="h-4 w-4 text-aurora-text-primary" />
              </div>
              <div>
                <h1 className="font-heading font-bold text-base">BON VOYAGE AI Assistant</h1>
                <p className="text-[11px] text-aurora-text-muted">
                  Multilingual · Grounded in Retrieved Travel Data
                </p>
              </div>
            </div>
            <Badge tone="info">{LOCALE_LABELS[locale]}</Badge>
          </div>

          <div className="flex-1 p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[62vh]">
            {messages.length === 0 ? (
              <div className="py-8 text-center space-y-6 max-w-2xl mx-auto">
                <div className="space-y-2">
                  <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-aurora-text-primary">
                    {t("ai_welcome")}
                  </h2>
                  <p className="text-sm text-aurora-text-secondary">
                    Ask in English, Tamil, or Hindi to compare transport options, estimate budgets,
                    or generate an itinerary.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="px-3.5 py-2 rounded-md bg-aurora-bg-card border border-aurora-border-default hover:border-aurora-border-active text-xs text-aurora-text-primary transition-colors text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-3xl rounded-xl p-4 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === "user"
                        ? "bg-aurora-primary text-aurora-text-primary"
                        : "bg-aurora-bg-card border border-aurora-border-default text-aurora-text-primary"
                    }`}
                  >
                    {msg.content}

                    {msg.role === "assistant" && (
                      <div className="mt-3 pt-2 border-t border-aurora-border-default flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => copyText(msg.id, msg.content)}
                          className="text-xs text-aurora-text-muted hover:text-aurora-accent-cyan inline-flex items-center gap-1"
                        >
                          {copiedId === msg.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedId === msg.id ? "Copied" : "Copy"}
                        </button>
                        <button
                          type="button"
                          onClick={() => speakText(msg.content)}
                          className="text-xs text-aurora-text-muted hover:text-aurora-accent-cyan inline-flex items-center gap-1"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Listen
                        </button>
                        <button
                          type="button"
                          onClick={retryLastPrompt}
                          className="text-xs text-aurora-text-muted hover:text-aurora-accent-cyan inline-flex items-center gap-1"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Retry
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Structured Comparison Cards */}
                  {msg.structured_payload?.transport_comparison && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-3xl">
                      {msg.structured_payload.transport_comparison.map((row, idx) => (
                        <GlassPanel key={idx} className="p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm">{row.mode}</span>
                            <DataStatusBadge status={row.data_status} />
                          </div>
                          <div className="text-xs text-aurora-text-secondary">{row.service}</div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-base font-bold text-aurora-accent-cyan tabular-nums">
                              {row.price_range}
                            </span>
                            <span className="text-xs text-aurora-text-muted tabular-nums">
                              {row.duration}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => saveRecommendedJourney(row.service, row.mode)}
                            className="text-[11px] text-aurora-text-link hover:underline inline-flex items-center gap-1 pt-1"
                          >
                            <Bookmark className="h-3 w-3" /> Save Journey
                          </button>
                        </GlassPanel>
                      ))}
                    </div>
                  )}

                  {/* Budget Summary Card */}
                  {msg.structured_payload?.budget_summary && (
                    <GlassPanel className="p-4 w-full max-w-3xl flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="text-xs text-aurora-text-muted block">Estimated Trip Cost</span>
                        <span className="text-xl font-bold text-aurora-accent-cyan tabular-nums">
                          {formatINR(msg.structured_payload.budget_summary.estimated_total_inr)}
                        </span>
                      </div>
                      <Badge
                        tone={msg.structured_payload.budget_summary.within_budget ? "success" : "warning"}
                      >
                        {msg.structured_payload.budget_summary.within_budget
                          ? "Within Budget"
                          : "Over Budget"}
                      </Badge>
                      <Link href="/budget-optimizer" className="text-xs text-aurora-text-link underline">
                        Open Budget Optimizer →
                      </Link>
                    </GlassPanel>
                  )}

                  {/* Itinerary Summary Card */}
                  {msg.structured_payload?.itinerary && (
                    <GlassPanel className="p-4 w-full max-w-3xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{msg.structured_payload.itinerary.title}</span>
                        <span className="text-sm font-bold text-aurora-accent-cyan tabular-nums">
                          {formatINR(msg.structured_payload.itinerary.estimated_total_inr)}
                        </span>
                      </div>
                      <div className="space-y-1 text-xs text-aurora-text-secondary">
                        {msg.structured_payload.itinerary.days.map((d) => (
                          <div key={d.day_number} className="flex justify-between">
                            <span>Day {d.day_number}: {d.theme_title}</span>
                            <span className="tabular-nums">{formatINR(d.estimated_daily_cost_inr)}</span>
                          </div>
                        ))}
                      </div>
                    </GlassPanel>
                  )}
                </div>
              ))
            )}
            {loading && (
              <div className="text-xs text-aurora-accent-cyan animate-pulse">
                Analyzing retrieved routes, costs, and destination guides...
              </div>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 sm:p-4 border-t border-aurora-border-default bg-aurora-bg-card/80 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleVoiceInput}
              aria-label="Voice input"
              className="min-h-[44px] min-w-[44px] rounded-md bg-aurora-bg-input border border-aurora-border-default flex items-center justify-center text-aurora-text-secondary hover:text-aurora-accent-cyan"
            >
              <Mic className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask e.g. 'Compare train and bus from Salem to Chennai'..."
              className="flex-1 min-h-[44px] bg-aurora-bg-input border border-aurora-border-default focus:border-aurora-border-active rounded-md px-4 text-sm outline-none"
            />
            <Button type="submit" loading={loading} leftIcon={<Send className="h-4 w-4" />}>
              Send
            </Button>
          </form>
        </div>

        {/* Right Travel Context & Quick Budget Panel */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4">
          <GlassPanel className="p-4 space-y-3">
            <h2 className="font-heading font-bold text-sm text-aurora-accent-cyan">
              Travel Context
            </h2>
            <p className="text-xs text-aurora-text-secondary leading-relaxed">
              Ask about any Indian corridor (e.g., Salem → Chennai, Chennai → Ooty) to receive
              deterministic cost, duration, and itinerary cards.
            </p>
            <div className="space-y-2 pt-2 border-t border-aurora-border-default text-xs">
              <Link href="/compare?from=salem&to=chennai" className="block text-aurora-text-link hover:underline">
                → Open Salem → Chennai Comparison
              </Link>
              <Link href="/budget-optimizer" className="block text-aurora-text-link hover:underline">
                → Open Smart Budget Optimizer
              </Link>
              <Link href="/itinerary" className="block text-aurora-text-link hover:underline">
                → Open AI Itinerary Planner
              </Link>
            </div>
          </GlassPanel>
        </aside>
      </div>
    </AppShell>
  );
}

export default function AIAssistantPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-aurora-text-muted">Loading AI Assistant...</div>}>
      <AIAssistantContent />
    </Suspense>
  );
}
