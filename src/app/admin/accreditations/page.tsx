"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  DatabaseBackup,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import MediaUploaderField from "@/components/admin/MediaUploaderField";
import siteFallback from "@/data/site.json";
import type {
  AccreditationCategory,
  AccreditationRecord,
  PublishStatus,
} from "@/lib/cms/types";

const CATEGORIES: AccreditationCategory[] = [
  "Accreditation",
  "Ranking",
  "Approval",
  "Membership",
];

interface FormState {
  label: string;
  category: AccreditationCategory;
  grade: string;
  asset: string;
  mediaId: number | null;
  altText: string;
  description: string;
  linkUrl: string;
  status: PublishStatus;
  isFeatured: boolean;
}

const EMPTY_FORM: FormState = {
  label: "",
  category: "Accreditation",
  grade: "",
  asset: "",
  mediaId: null,
  altText: "",
  description: "",
  linkUrl: "",
  status: "published",
  isFeatured: false,
};

export default function AccreditationsAdminPage() {
  const [items, setItems] = useState<AccreditationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceMode, setSourceMode] = useState<"postgres" | "json-fallback">("postgres");
  const [apiError, setApiError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch("/api/cms/accreditations", { cache: "no-store" });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: AccreditationRecord[];
        error?: string;
      };
      if (!res.ok || !json.ok || !Array.isArray(json.data)) {
        throw new Error(json.error || `API failed (HTTP ${res.status})`);
      }
      setItems(json.data);
      setSourceMode("postgres");
    } catch (err) {
      const message = err instanceof Error ? err.message : "PostgreSQL API unavailable";
      setApiError(message);
      setSourceMode("json-fallback");
      // Preview JSON fallback records in read-only mode
      setItems(
        siteFallback.accreditation.badges.map((b, idx) => ({
          id: -(idx + 1),
          label: b.label,
          category: "Accreditation",
          grade: "",
          asset: b.asset,
          mediaId: null,
          altText: b.label,
          description: "Loaded from static src/data/site.json fallback",
          linkUrl: "",
          sortOrder: idx,
          status: "published",
          isFeatured: false,
          createdAt: "",
          updatedAt: "",
        })),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.label} ${item.grade} ${item.category} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, categoryFilter, statusFilter, search]);

  const publishedBadges = useMemo(
    () => items.filter((item) => item.status === "published"),
    [items],
  );

  function openCreate() {
    if (sourceMode !== "postgres") {
      setFeedback({
        type: "error",
        text: `Cannot add new records while PostgreSQL is disconnected (${apiError ?? "check .env"}). Verify that DATABASE_URL or PG* settings in .env contain the actual PostgreSQL credentials, then click Retry Connection.`,
      });
      return;
    }
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(item: AccreditationRecord) {
    setEditingId(item.id);
    setForm({
      label: item.label,
      category: item.category,
      grade: item.grade,
      asset: item.asset,
      mediaId: item.mediaId,
      altText: item.altText,
      description: item.description,
      linkUrl: item.linkUrl,
      status: item.status,
      isFeatured: item.isFeatured,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.label.trim() || !form.asset.trim()) {
      setFeedback({ type: "error", text: "Title and Badge Image are required." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const endpoint =
        editingId !== null ? `/api/cms/accreditations/${editingId}` : "/api/cms/accreditations";
      const method = editingId !== null ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to save accreditation");
      }

      setModalOpen(false);
      setFeedback({
        type: "ok",
        text: editingId !== null ? "Accreditation updated in PostgreSQL." : "New accreditation uploaded to PostgreSQL.",
      });
      await fetchItems();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Save failed",
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: AccreditationRecord) {
    if (sourceMode !== "postgres") return;
    setBusyId(item.id);
    try {
      const nextStatus: PublishStatus = item.status === "published" ? "draft" : "published";
      const res = await fetch(`/api/cms/accreditations/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Status update failed");
      await fetchItems();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFeatured(item: AccreditationRecord) {
    if (sourceMode !== "postgres") return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/cms/accreditations/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFeatured: !item.isFeatured }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Update failed");
      await fetchItems();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: AccreditationRecord) {
    if (sourceMode !== "postgres") return;
    if (!window.confirm(`Delete "${item.label}" from PostgreSQL?`)) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/cms/accreditations/${item.id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Delete failed");
      setFeedback({ type: "ok", text: `Deleted "${item.label}".` });
      await fetchItems();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Delete failed" });
    } finally {
      setBusyId(null);
    }
  }

  async function moveOrder(index: number, direction: -1 | 1) {
    if (sourceMode !== "postgres") return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setItems(next);

    try {
      const res = await fetch("/api/cms/accreditations/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: next.map((x) => x.id) }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Reorder failed");
      await fetchItems();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Reorder failed" });
      await fetchItems();
    }
  }

  async function handleSeedFromJson(overwrite: boolean) {
    if (
      overwrite &&
      !window.confirm("This will replace all Accreditations in PostgreSQL with site.json defaults. Continue?")
    ) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/cms/accreditations/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overwrite }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Seed failed");
      setFeedback({
        type: "ok",
        text: overwrite ? "Reset accreditations from site.json." : "Seeded accreditations from site.json.",
      });
      await fetchItems();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Seed failed" });
      setLoading(false);
    }
  }

  function exportJson() {
    const payload = {
      badges: publishedBadges.map((b) => ({
        label: b.label,
        asset: b.asset,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "accreditations-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell
      title="Accreditations, Approvals & Rankings"
      subtitle="Upload and manage accreditation badges stored in PostgreSQL (API-first with site.json fallback)"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            disabled={sourceMode !== "postgres"}
            onClick={() => void handleSeedFromJson(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <DatabaseBackup className="h-3.5 w-3.5" />
            <span>Reset from JSON</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16437d] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#10233d]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Accreditation</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {feedback && (
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {sourceMode === "json-fallback" && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <div>
              <div className="font-bold">PostgreSQL API Unavailable — Previewing Fallback JSON (`src/data/site.json`)</div>
              <p className="mt-1 text-xs text-amber-900/80">
                Reason: <code className="rounded bg-amber-100 px-1 py-0.5">{apiError}</code>. Configure <code className="rounded bg-amber-100 px-1 py-0.5">DATABASE_URL</code> or the individual <code className="rounded bg-amber-100 px-1 py-0.5">PG*</code> settings in <code className="rounded bg-amber-100 px-1 py-0.5">.env</code> using your actual PostgreSQL password (see <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code>), then click Retry Connection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchItems()}
              className="rounded-lg bg-amber-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Live Carousel Preview Strip */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#fca700]" />
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#10233d]">
                Live Homepage Strip Preview ({publishedBadges.length} Published)
              </h2>
            </div>
            <a
              href="/#outcomes"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#16437d] hover:underline"
            >
              <span>View on Homepage</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {publishedBadges.length > 0 ? (
            <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
              {publishedBadges.map((b) => (
                <div
                  key={b.id}
                  className="flex w-40 shrink-0 flex-col items-center rounded-xl border border-slate-200 bg-[#f5f5f5] p-3 text-center"
                >
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white p-2 shadow-sm">
                    <img src={b.asset} alt={b.altText || b.label} className="h-full w-full object-contain" />
                  </div>
                  <span className="mt-2.5 text-xs font-bold text-[#16437d] line-clamp-2">
                    {b.label}
                  </span>
                  {b.grade && (
                    <span className="mt-1 rounded bg-[#fca700]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#10233d]">
                      {b.grade}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              No published accreditation badges. Publish or add a badge below.
            </p>
          )}
        </section>

        {/* Filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search accreditations, grades..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-[#16437d] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        {/* Records Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#16437d]" />
              <span>Loading accreditations...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm font-medium text-slate-500">No accreditations match your filter.</p>
              {sourceMode === "postgres" && items.length === 0 && (
                <button
                  type="button"
                  onClick={() => void handleSeedFromJson(false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#16437d] px-4 py-2 text-xs font-semibold text-white"
                >
                  Seed Default Badges from JSON
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Badge</th>
                    <th className="px-4 py-3">Organization / Title</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item, idx) => {
                    const isBusy = busyId === item.id;
                    const canReorder =
                      sourceMode === "postgres" &&
                      search === "" &&
                      categoryFilter === "all" &&
                      statusFilter === "all";
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <span className="w-6 text-xs font-bold text-slate-400">
                              #{idx + 1}
                            </span>
                            {canReorder && (
                              <div className="flex flex-col">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => void moveOrder(idx, -1)}
                                  className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                                  aria-label="Move up"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === items.length - 1}
                                  onClick={() => void moveOrder(idx, 1)}
                                  className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                                  aria-label="Move down"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white p-1.5">
                            <img
                              src={item.asset}
                              alt={item.altText || item.label}
                              className="h-full w-full object-contain"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#10233d]">{item.label}</span>
                            {item.grade && (
                              <span className="rounded bg-[#fca700]/20 px-2 py-0.5 text-[11px] font-bold text-[#10233d]">
                                {item.grade}
                              </span>
                            )}
                            {item.mediaId && (
                              <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#16437d]">
                                PG Media #{item.mediaId}
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                              {item.description}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                            {item.category}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={sourceMode !== "postgres" || isBusy}
                            onClick={() => void toggleStatus(item)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                              item.status === "published"
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                                : "bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-200"
                            }`}
                          >
                            {item.status === "published" ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3" />
                            )}
                            <span className="capitalize">{item.status}</span>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={sourceMode !== "postgres" || isBusy}
                              onClick={() => void toggleFeatured(item)}
                              title="Toggle featured"
                              className={`rounded-lg border p-1.5 transition ${
                                item.isFeatured
                                  ? "border-[#fca700] bg-[#fca700]/15 text-[#c88400]"
                                  : "border-slate-200 text-slate-400 hover:text-slate-600"
                              }`}
                            >
                              <Star className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={sourceMode !== "postgres" || isBusy}
                              onClick={() => openEdit(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={sourceMode !== "postgres" || isBusy}
                              onClick={() => void handleDelete(item)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-40"
                              aria-label={`Delete ${item.label}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#10233d]">
                  {editingId !== null ? "Edit Accreditation" : "Upload New Accreditation"}
                </h2>
                <p className="text-xs text-slate-500">
                  Saved directly in PostgreSQL (`accreditations` + `media_assets`).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Organization / Badge Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.label}
                    onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                    placeholder="e.g. NAAC A+ Grade"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#16437d] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        category: e.target.value as AccreditationCategory,
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#16437d] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Grade / Rank / Year
                  </label>
                  <input
                    type="text"
                    value={form.grade}
                    onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}
                    placeholder="e.g. A+ (Cycle 1)"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#16437d] focus:outline-none"
                  />
                </div>
              </div>

              <MediaUploaderField
                label="Badge Image *"
                value={form.asset}
                mediaId={form.mediaId}
                moduleSlug="accreditations"
                showBadgePresets
                onChange={(nextUrl, nextMediaId) =>
                  setForm((f) => ({
                    ...f,
                    asset: nextUrl,
                    mediaId: nextMediaId === undefined ? f.mediaId : nextMediaId,
                  }))
                }
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Image Alt Text
                  </label>
                  <input
                    type="text"
                    value={form.altText}
                    onChange={(e) => setForm((f) => ({ ...f, altText: e.target.value }))}
                    placeholder="Accessible label for screen readers"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#16437d] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Verification / Certificate Link
                  </label>
                  <input
                    type="text"
                    value={form.linkUrl}
                    onChange={(e) => setForm((f) => ({ ...f, linkUrl: e.target.value }))}
                    placeholder="https://... or /naac"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#16437d] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Description / Validity Notes
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Optional details for admin reference"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#16437d] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-slate-600">Publish Status:</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as PublishStatus }))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-[#16437d]"
                  />
                  <span>Featured Badge</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16437d] px-5 py-2 text-xs font-semibold text-white hover:bg-[#10233d] disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>{editingId !== null ? "Save Changes" : "Upload to PostgreSQL"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
