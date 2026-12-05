"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge, Card } from "@/components/ui/Surface";
import { EmptyState, PermissionDeniedState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

export default function AIHistoryPage() {
  const { user } = useApp();

  const { data, isLoading } = useQuery({
    queryKey: ["ai-history"],
    queryFn: () =>
      apiRequest<{
        conversations: {
          id: string;
          title: string;
          language: string;
          updated_at: string;
          message_count: number;
        }[];
      }>("/ai/conversations"),
    enabled: !!user,
  });

  return (
    <AppShell showSidebar>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Badge tone="info">AI Conversation History</Badge>
            <h1 className="font-heading font-bold text-2xl mt-2">Saved AI Consultations</h1>
          </div>
          <Link href="/ai-assistant">
            <Button size="sm">Open AI Chat</Button>
          </Link>
        </div>

        {!user && (
          <PermissionDeniedState message="Sign in to view your saved AI conversation history." />
        )}

        {user && isLoading && <SkeletonCard />}

        {user && !isLoading && (!data?.conversations || data.conversations.length === 0) && (
          <EmptyState
            title="No saved conversations yet"
            description="Start asking BON VOYAGE AI for transport comparisons or itineraries."
            actionLabel="Start Chat"
            actionHref="/ai-assistant"
          />
        )}

        <div className="space-y-3">
          {data?.conversations?.map((c) => (
            <Card key={c.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <MessageSquare className="h-5 w-5 text-aurora-accent-cyan" />
                <div>
                  <h2 className="font-semibold text-sm">{c.title}</h2>
                  <p className="text-xs text-aurora-text-muted">
                    Language: {c.language.toUpperCase()} · {c.message_count} messages
                  </p>
                </div>
              </div>
              <Link href={`/ai-assistant?conversation=${c.id}`}>
                <Button variant="secondary" size="sm">Open</Button>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
