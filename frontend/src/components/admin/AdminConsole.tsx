"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  BedDouble,
  FileText,
  Globe,
  Map,
  Server,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { TransportCostBarChart } from "@/components/budget/BudgetCharts";
import { Button } from "@/components/ui/Button";
import { Badge, Card, DataStatusBadge } from "@/components/ui/Surface";
import { PermissionDeniedState, SkeletonCard } from "@/components/ui/SystemStates";
import { apiRequest } from "@/lib/api";
import { useApp } from "@/stores/app-provider";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: ShieldCheck },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/providers", label: "Providers", icon: Server },
  { href: "/admin/routes", label: "Routes", icon: Map },
  { href: "/admin/destinations", label: "Tourist Info", icon: Globe },
  { href: "/admin/accommodation", label: "Accommodations", icon: BedDouble },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/reports", label: "Reports", icon: FileText },
  { href: "/admin/monitoring", label: "API Monitoring", icon: Activity },
  { href: "/admin/system-health", label: "System Health", icon: Activity },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: FileText },
  { href: "/admin/settings", label: "Admin Settings", icon: Settings },
];

export function AdminConsole({ section = "overview" }: { section?: string }) {
  const pathname = usePathname();
  const { user, authLoading, pushToast } = useApp();
  const qc = useQueryClient();

  const isAdmin = user?.role === "admin";

  const { data: analytics, isLoading } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: () =>
      apiRequest<{
        stats_source: string;
        total_users: number;
        total_searches: number;
        total_saved_trips: number;
        total_destinations: number;
        popular_routes: { origin: string; destination: string; search_count: number }[];
      }>("/admin/analytics"),
    enabled: isAdmin,
  });

  const { data: usersData } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () =>
      apiRequest<{
        users: { id: string; email: string; role: string; full_name: string; is_active: boolean }[];
      }>("/admin/users"),
    enabled: isAdmin && (section === "users" || section === "overview"),
  });

  const { data: providersData } = useQuery({
    queryKey: ["admin-providers"],
    queryFn: () =>
      apiRequest<{
        providers: {
          id: string;
          code: string;
          name: string;
          mode_code: string;
          integration_status: string;
          is_active: boolean;
        }[];
      }>("/admin/providers"),
    enabled: isAdmin && (section === "providers" || section === "monitoring" || section === "overview"),
  });

  const { data: routesData } = useQuery({
    queryKey: ["admin-routes"],
    queryFn: () =>
      apiRequest<{
        routes: { id: string; title: string; origin_slug: string; destination_slug: string; distance_km: number; data_status: string }[];
      }>("/admin/routes"),
    enabled: isAdmin && section === "routes",
  });

  const { data: healthData } = useQuery({
    queryKey: ["admin-health"],
    queryFn: () =>
      apiRequest<{
        api_status: string;
        database_connected: boolean;
        provider_health: { provider_code: string; provider_name: string; status: string; message: string }[];
        recent_logs: { id: string; level: string; component: string; message: string; created_at: string }[];
      }>("/admin/system-health"),
    enabled: isAdmin && (section === "system-health" || section === "monitoring" || section === "overview"),
  });

  const { data: auditData } = useQuery({
    queryKey: ["admin-audit"],
    queryFn: () =>
      apiRequest<{
        audit_logs: { id: string; action: string; target_type: string; target_id: string; created_at: string }[];
      }>("/admin/audit-logs"),
    enabled: isAdmin && (section === "audit-logs" || section === "reports"),
  });

  const { data: destsData } = useQuery({
    queryKey: ["admin-destinations"],
    queryFn: () =>
      apiRequest<{
        destinations: {
          id: string;
          slug: string;
          title: string;
          category: string;
          avg_daily_budget_inr: number;
          attractions_count: number;
          data_status: string;
        }[];
      }>("/admin/destinations"),
    enabled: isAdmin && section === "destinations",
  });

  const { data: accomData } = useQuery({
    queryKey: ["admin-accommodation"],
    queryFn: () =>
      apiRequest<{
        accommodations: {
          id: string;
          name: string;
          location_slug: string;
          tier: string;
          estimated_price_per_night_inr: number;
          data_status: string;
        }[];
      }>("/admin/accommodation"),
    enabled: isAdmin && section === "accommodation",
  });

  const updateUserRole = async (userId: string, roleName: string) => {
    try {
      await apiRequest(`/admin/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role_name: roleName }),
      });
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      qc.invalidateQueries({ queryKey: ["admin-audit"] });
      pushToast({ title: `Updated role to ${roleName}`, variant: "success" });
    } catch (err) {
      pushToast({ title: "Role update failed", description: (err as Error).message, variant: "error" });
    }
  };

  const toggleProvider = async (id: string, nextActive: boolean) => {
    try {
      await apiRequest(`/admin/providers/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: nextActive }),
      });
      qc.invalidateQueries({ queryKey: ["admin-providers"] });
      pushToast({ title: "Provider status updated", variant: "success" });
    } catch (err) {
      pushToast({ title: "Update failed", description: (err as Error).message, variant: "error" });
    }
  };

  const testProviderConnection = async (id: string) => {
    try {
      const res = await apiRequest<{ status: string; message: string; tested_at: string }>(
        `/admin/providers/${id}/test`,
        { method: "POST" }
      );
      qc.invalidateQueries({ queryKey: ["admin-audit"] });
      pushToast({
        title: `Connection Check: ${res.status}`,
        description: `${res.message} (${new Date(res.tested_at).toLocaleTimeString()})`,
        variant: "info",
      });
    } catch (err) {
      pushToast({ title: "Connection test failed", description: (err as Error).message, variant: "error" });
    }
  };

  if (authLoading) {
    return (
      <AppShell>
        <div className="p-8"><SkeletonCard /></div>
      </AppShell>
    );
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="p-6 py-16 space-y-4">
          <PermissionDeniedState message="Server-side administrator role is required to access BON VOYAGE Admin tools." />
          <div className="text-center">
            <Link href="/admin/login" className="text-xs text-aurora-text-link underline">
              Go to Admin Sign-In →
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="violet">Protected Admin Console · RBAC Enforced</Badge>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl mt-1.5">
              BON VOYAGE Administration
            </h1>
          </div>
          <span className="text-xs text-aurora-text-muted">
            Stats source: {analytics?.stats_source || "real_database_derived"}
          </span>
        </div>

        {/* Admin Sub-Navigation */}
        <div className="flex flex-wrap gap-1.5 p-2 rounded-lg bg-aurora-bg-secondary border border-aurora-border-default">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-sm text-xs font-medium ${
                  active
                    ? "bg-aurora-primary text-aurora-text-primary"
                    : "text-aurora-text-secondary hover:bg-aurora-bg-card"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* KPI Strip */}
        {isLoading ? (
          <SkeletonCard />
        ) : (
          analytics && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-4">
                <span className="text-xs text-aurora-text-muted">Registered Users</span>
                <div className="text-2xl font-bold text-aurora-accent-cyan tabular-nums mt-1">
                  {analytics.total_users}
                </div>
              </Card>
              <Card className="p-4">
                <span className="text-xs text-aurora-text-muted">Journey Searches</span>
                <div className="text-2xl font-bold text-aurora-accent-cyan tabular-nums mt-1">
                  {analytics.total_searches}
                </div>
              </Card>
              <Card className="p-4">
                <span className="text-xs text-aurora-text-muted">Saved Trips</span>
                <div className="text-2xl font-bold text-aurora-accent-cyan tabular-nums mt-1">
                  {analytics.total_saved_trips}
                </div>
              </Card>
              <Card className="p-4">
                <span className="text-xs text-aurora-text-muted">Curated Destinations</span>
                <div className="text-2xl font-bold text-aurora-accent-cyan tabular-nums mt-1">
                  {analytics.total_destinations}
                </div>
              </Card>
            </div>
          )
        )}

        {/* Section-specific content */}
        {(section === "overview" || section === "users") && usersData && (
          <Card className="p-5 space-y-3 overflow-x-auto">
            <h2 className="font-heading font-bold text-lg">User Management</h2>
            <table className="w-full text-left text-xs">
              <thead className="text-aurora-text-muted border-b border-aurora-border-default">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-aurora-border-default">
                {usersData.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-medium">{u.full_name}</td>
                    <td className="py-2.5 pr-4 text-aurora-text-secondary">{u.email}</td>
                    <td className="py-2.5 pr-4">
                      <select
                        aria-label={`Role for ${u.email}`}
                        value={u.role}
                        onChange={(e) => updateUserRole(u.id, e.target.value)}
                        className="bg-aurora-bg-input border border-aurora-border-default rounded-sm px-2 py-1 text-xs capitalize"
                      >
                        <option value="traveler">traveler</option>
                        <option value="moderator">moderator</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-2.5">
                      <Badge tone={u.is_active ? "success" : "error"}>
                        {u.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {(section === "overview" || section === "providers" || section === "monitoring") && providersData && (
          <Card className="p-5 space-y-3">
            <h2 className="font-heading font-bold text-lg">Transport Provider Integrations</h2>
            <div className="space-y-2.5">
              {providersData.providers.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-md bg-aurora-bg-secondary border border-aurora-border-default flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm">{p.name}</div>
                    <div className="text-xs text-aurora-text-muted">
                      Mode: {p.mode_code} · Status: {p.integration_status}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => testProviderConnection(p.id)}
                    >
                      Test Connection
                    </Button>
                    <Button
                      size="sm"
                      variant={p.is_active ? "secondary" : "primary"}
                      onClick={() => toggleProvider(p.id, !p.is_active)}
                    >
                      {p.is_active ? "Enabled (Disable)" : "Disabled (Enable)"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {section === "routes" && routesData && (
          <Card className="p-5 space-y-3">
            <h2 className="font-heading font-bold text-lg">Seeded Multimodal Routes</h2>
            {routesData.routes.map((r) => (
              <div key={r.id} className="p-3 rounded-md bg-aurora-bg-secondary flex justify-between items-center text-sm">
                <span>{r.title} ({r.origin_slug} → {r.destination_slug})</span>
                <DataStatusBadge status={r.data_status} />
              </div>
            ))}
          </Card>
        )}

        {(section === "overview" || section === "system-health" || section === "monitoring") && healthData && (
          <Card className="p-5 space-y-3">
            <h2 className="font-heading font-bold text-lg">System Health & Provider Feeds</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {healthData.provider_health.map((ph) => (
                <div key={ph.provider_code} className="p-3 rounded-md bg-aurora-bg-secondary border border-aurora-border-default space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm">{ph.provider_name}</span>
                    <DataStatusBadge status={ph.status} />
                  </div>
                  <p className="text-xs text-aurora-text-muted">{ph.message}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {(section === "audit-logs" || section === "reports") && auditData && (
          <Card className="p-5 space-y-3">
            <h2 className="font-heading font-bold text-lg">Admin Audit Logs</h2>
            <div className="space-y-2 text-xs">
              {auditData.audit_logs.map((a) => (
                <div key={a.id} className="p-3 rounded-md bg-aurora-bg-secondary flex justify-between">
                  <span className="font-semibold">{a.action} ({a.target_type})</span>
                  <span className="text-aurora-text-muted tabular-nums">{a.created_at}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {section === "destinations" && destsData && (
          <Card className="p-5 space-y-3 overflow-x-auto">
            <h2 className="font-heading font-bold text-lg">
              Tourist Information Management ({destsData.destinations.length})
            </h2>
            <table className="w-full text-left text-xs">
              <thead className="text-aurora-text-muted border-b border-aurora-border-default">
                <tr>
                  <th className="py-2 pr-4">Destination</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Attractions</th>
                  <th className="py-2 pr-4">Est. Daily Budget</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-aurora-border-default">
                {destsData.destinations.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2.5 pr-4 font-semibold">{d.title}</td>
                    <td className="py-2.5 pr-4">{d.category}</td>
                    <td className="py-2.5 pr-4 tabular-nums">{d.attractions_count}</td>
                    <td className="py-2.5 pr-4 tabular-nums text-aurora-accent-cyan">₹{d.avg_daily_budget_inr}</td>
                    <td className="py-2.5"><DataStatusBadge status={d.data_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {section === "accommodation" && accomData && (
          <Card className="p-5 space-y-3 overflow-x-auto">
            <h2 className="font-heading font-bold text-lg">
              Accommodation Data Management ({accomData.accommodations.length})
            </h2>
            <table className="w-full text-left text-xs">
              <thead className="text-aurora-text-muted border-b border-aurora-border-default">
                <tr>
                  <th className="py-2 pr-4">Property</th>
                  <th className="py-2 pr-4">City</th>
                  <th className="py-2 pr-4">Tier</th>
                  <th className="py-2 pr-4">Est. Rate/Night</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-aurora-border-default">
                {accomData.accommodations.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-semibold">{a.name}</td>
                    <td className="py-2.5 pr-4 capitalize">{a.location_slug}</td>
                    <td className="py-2.5 pr-4 capitalize">{a.tier.replace("_", "-")}</td>
                    <td className="py-2.5 pr-4 tabular-nums text-aurora-accent-cyan">₹{a.estimated_price_per_night_inr}</td>
                    <td className="py-2.5"><DataStatusBadge status={a.data_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {(section === "overview" || section === "analytics" || section === "settings") && analytics && (
          <Card className="p-5 space-y-4">
            <h2 className="font-heading font-bold text-lg capitalize">
              {section === "overview" ? "Popular Corridors & Search Trends" : `${section} Overview`}
            </h2>
            <p className="text-sm text-aurora-text-secondary">
              Database-derived search analytics and platform governance settings.
            </p>
            {analytics.popular_routes.length > 0 && (
              <TransportCostBarChart
                data={analytics.popular_routes.map((r) => ({
                  name: `${r.origin}→${r.destination}`,
                  price: r.search_count,
                  durationHrs: r.search_count,
                }))}
              />
            )}
            <div className="space-y-2 text-xs">
              {analytics.popular_routes.map((r) => (
                <div key={`${r.origin}-${r.destination}`} className="p-3 rounded-md bg-aurora-bg-secondary flex justify-between capitalize">
                  <span>{r.origin} → {r.destination}</span>
                  <span className="font-bold text-aurora-accent-cyan tabular-nums">{r.search_count} searches</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
