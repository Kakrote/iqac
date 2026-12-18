"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Database,
  ExternalLink,
  FolderOpen,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { CMS_MODULES } from "@/lib/cms/modules";
import type { CmsAuditLogRecord } from "@/lib/cms/types";

interface ModuleStat {
  slug: string;
  name: string;
  group: string;
  publishedCount: number;
  draftCount: number;
  initialized: boolean;
  updatedAt: string | null;
}

interface HealthResponse {
  ok: boolean;
  db: {
    connected: boolean;
    latencyMs: number | null;
    database: string | null;
    error: string | null;
  };
  fallbackActive: boolean;
  counts: {
    accreditations: number;
    entries: number;
    media: number;
    mediaBytes: number;
  };
  auditLogs: CmsAuditLogRecord[];
  modules: ModuleStat[];
}

export default function AdminDashboardPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [seedingAll, setSeedingAll] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cms/health", { cache: "no-store" });
      const data = (await res.json()) as HealthResponse;
      setHealth(data);
    } catch {
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  async function handleSeedAll() {
    setSeedingAll(true);
    setBannerMsg(null);
    try {
      const res = await fetch("/api/cms/seed-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overwrite: false }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to seed PostgreSQL");
      }
      setBannerMsg({
        type: "ok",
        text: "All empty modules seeded into PostgreSQL from src/data/*.json.",
      });
      await loadHealth();
    } catch (err) {
      setBannerMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to seed modules",
      });
    } finally {
      setSeedingAll(false);
    }
  }

  const statMap = new Map((health?.modules ?? []).map((m) => [m.slug, m]));
  const dbConnected = Boolean(health?.db?.connected);

  return (
    <AdminShell
      title="CMS Control Center"
      subtitle="Modular PostgreSQL CMS with automatic JSON fallback for every IQAC section"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadHealth()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={!dbConnected || seedingAll}
            onClick={() => void handleSeedAll()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16437d] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#10233d] disabled:opacity-50"
          >
            {seedingAll ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#fca700]" />
            )}
            <span>Seed Empty Modules from JSON</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {bannerMsg && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              bannerMsg.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {bannerMsg.text}
          </div>
        )}

        {/* Database & Fallback Status Banner */}
        {health && !dbConnected && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="space-y-1.5 text-sm">
                <div className="font-bold">
                  PostgreSQL is currently unreachable — Live website is safely serving static JSON fallback
                </div>
                <p className="text-amber-900/80">
                  Error: <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">{health.db.error}</code>
                </p>
                <p className="text-xs text-amber-900/80">
                  Set <code className="rounded bg-amber-100 px-1 py-0.5">DATABASE_URL</code> in{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5">.env</code> (see{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code>) and ensure PostgreSQL is running. Tables auto-create on first request.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Featured Start Card: Accreditations */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#16437d] via-[#123666] to-[#0d2444] p-6 text-white shadow-soft">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fca700]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#fca700]">
                <Award className="h-3.5 w-3.5" /> Primary Active Module
              </span>
              <h2 className="text-2xl font-bold tracking-tight">
                Accreditations, Approvals & Rankings Manager
              </h2>
              <p className="text-sm text-sky-100/85">
                Upload badge images directly to PostgreSQL, edit titles and grades, reorder the homepage marquee, toggle Draft/Published status, and preview live fallback behavior.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/admin/accreditations"
                className="inline-flex items-center gap-2 rounded-xl bg-[#fca700] px-5 py-3 text-sm font-bold text-[#10233d] shadow transition hover:bg-[#ffb72b]"
              >
                <span>Open Accreditations CMS</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="/#outcomes"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/20"
              >
                <span>Preview Section</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Database Status</span>
              <Database className="h-4 w-4 text-[#16437d]" />
            </div>
            <div className="mt-3 flex items-center gap-2 text-xl font-bold text-[#10233d]">
              {dbConnected ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  <span>Connected</span>
                </>
              ) : (
                <span>Fallback Active</span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {dbConnected
                ? `${health?.db.database} (${health?.db.latencyMs ?? 0}ms)`
                : "Serving src/data/*.json"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Accreditations</span>
              <Award className="h-4 w-4 text-[#fca700]" />
            </div>
            <div className="mt-3 text-2xl font-bold text-[#10233d]">
              {health?.counts.accreditations ?? 0}
            </div>
            <p className="mt-1 text-xs text-slate-500">Stored in `accreditations` table</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>CMS Section Entries</span>
              <Layers className="h-4 w-4 text-[#16437d]" />
            </div>
            <div className="mt-3 text-2xl font-bold text-[#10233d]">
              {health?.counts.entries ?? 0}
            </div>
            <p className="mt-1 text-xs text-slate-500">Across {CMS_MODULES.length - 1} section modules</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Postgres Media Assets</span>
              <FolderOpen className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-3 text-2xl font-bold text-[#10233d]">
              {health?.counts.media ?? 0}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {((health?.counts.mediaBytes ?? 0) / 1024).toFixed(1)} KB stored in BYTEA
            </p>
          </div>
        </div>

        {/* All Modules Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#10233d]">All Site CMS Modules</h2>
              <p className="text-sm text-slate-500">
                Each section has its own module backed by PostgreSQL with automatic JSON fallback.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {CMS_MODULES.map((mod) => {
              const stat = statMap.get(mod.slug);
              const href = mod.dedicatedRoute ?? `/admin/modules/${mod.slug}`;
              return (
                <article
                  key={mod.slug}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#16437d]/40 hover:shadow-md"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        {mod.group}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          stat?.initialized
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {stat?.initialized
                          ? `${stat.publishedCount} published${stat.draftCount ? ` • ${stat.draftCount} draft` : ""}`
                          : "JSON baseline"}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#10233d]">{mod.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                    <a
                      href={mod.routePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#16437d]"
                    >
                      <span>{mod.routePath}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>

                    <a
                      href={href}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#16437d] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#10233d]"
                    >
                      <span>Manage</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Recent Activity */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-bold text-[#10233d]">Recent PostgreSQL Activity</h2>
          {health?.auditLogs && health.auditLogs.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {health.auditLogs.map((log) => (
                <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-[#16437d]">
                      {log.moduleSlug}
                    </span>
                    <span className="text-slate-700">{log.summary}</span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              No CMS changes logged yet. Any uploads, edits, or seeds will appear here.
            </p>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
