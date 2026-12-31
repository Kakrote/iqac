"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Film,
  FolderOpen,
  Layers,
  LayoutDashboard,
  Menu,
  MessageSquareQuote,
  Newspaper,
  ShieldAlert,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";
import { CMS_MODULES } from "@/lib/cms/modules";

interface HealthState {
  connected: boolean;
  database: string | null;
  latencyMs: number | null;
  error: string | null;
}

const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  accreditations: Award,
  news: Newspaper,
  videos: Film,
  leadership: MessageSquareQuote,
  naac: FileText,
  nirf: FileText,
  aishe: FileText,
  "our-team": Users,
  composition: Layers,
  strategies: Target,
  functions: Sparkles,
  benefits: BookOpen,
  outcomes: Award,
};

export default function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState<HealthState | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/cms/health", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.db) {
          setHealth(data.db);
        }
      })
      .catch(() => {
        if (active) {
          setHealth({
            connected: false,
            database: null,
            latencyMs: null,
            error: "Health check failed",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const groups: Array<{ label: string; slugs: string[] }> = [
    {
      label: "Homepage Sections",
      slugs: ["accreditations", "news", "videos", "leadership", "outcomes"],
    },
    {
      label: "Rankings & Reports",
      slugs: ["naac", "nirf", "aishe"],
    },
    {
      label: "IQAC Governance",
      slugs: ["our-team", "composition", "strategies", "functions", "benefits"],
    },
  ];

  const navContent = (
    <div className="flex h-full flex-col bg-[#0f2342] text-white">
      <div className="border-b border-white/10 px-5 py-5">
        <a href="/admin" className="flex items-center gap-3">
          <Image
            src="/logo/iqac.png"
            alt="IQAC"
            width={1475}
            height={494}
            className="h-10 w-auto max-w-24 object-contain"
            priority
          />
          <div>
            <div className="text-sm font-bold tracking-wide uppercase">IQAC CMS</div>
            <div className="text-xs text-sky-200/80">Uttaranchal University</div>
          </div>
        </a>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <a
            href="/admin"
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              pathname === "/admin"
                ? "bg-[#16437d] text-white shadow-sm ring-1 ring-white/15"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0 text-[#fca700]" />
            <span>Dashboard Overview</span>
          </a>
          <a
            href="/admin/media"
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              pathname === "/admin/media"
                ? "bg-[#16437d] text-white shadow-sm ring-1 ring-white/15"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <FolderOpen className="h-4 w-4 shrink-0 text-sky-300" />
            <span>PostgreSQL Media Library</span>
          </a>
        </div>

        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-sky-200/60">
              {group.label}
            </div>
            <div className="space-y-1">
              {group.slugs.map((slug) => {
                const mod = CMS_MODULES.find((m) => m.slug === slug);
                if (!mod) return null;
                const href = mod.dedicatedRoute ?? `/admin/modules/${mod.slug}`;
                const active = pathname === href;
                const Icon = MODULE_ICONS[slug] ?? Layers;
                return (
                  <a
                    key={mod.slug}
                    href={href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                      active
                        ? "bg-[#16437d] font-semibold text-white ring-1 ring-white/15"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0 text-sky-300" />
                      <span className="truncate">{mod.shortName}</span>
                    </span>
                    {mod.slug === "accreditations" && (
                      <span className="rounded bg-[#fca700]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#fca700]">
                        CORE
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 p-4 space-y-3">
        <div
          className={`rounded-lg px-3 py-2.5 text-xs ${
            health?.connected
              ? "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/30"
              : "bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/30"
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {health?.connected ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>PostgreSQL Connected</span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-3.5 w-3.5 text-[#fca700]" />
                <span>{health === null ? "Checking PostgreSQL..." : "JSON Fallback Mode"}</span>
              </>
            )}
          </div>
          <p className="mt-1 text-[11px] opacity-80 truncate">
            {health?.connected
              ? `${health.database ?? "postgres"} • ${health.latencyMs ?? 0}ms`
              : health?.error ?? "Configure DATABASE_URL in .env"}
          </p>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
        >
          <span>View Live Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="h-1 w-full bg-gradient-to-r from-[#fca700] via-[#fca700] to-[#16437d]" />
      <div className="flex min-h-[calc(100vh-4px)]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[85vw]">
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="absolute right-3 top-4 rounded-md p-1.5 text-white/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
              {navContent}
            </aside>
          </div>
        )}

        {/* Main Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-[#10233d] sm:text-2xl">
                    {title}
                  </h1>
                  {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    health?.connected
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                  }`}
                >
                  <Database className="h-3.5 w-3.5" />
                  {health?.connected ? "API + PostgreSQL" : "API Offline → JSON Fallback"}
                </span>
                {actions}
              </div>
            </div>
          </header>

          <main className="flex-1 p-5 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
