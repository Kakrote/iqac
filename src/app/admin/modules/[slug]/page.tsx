"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  DatabaseBackup,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import MediaUploaderField from "@/components/admin/MediaUploaderField";
import { getModuleDefinition, getSeedEntriesForModule } from "@/lib/cms/modules";
import type { CmsEntryRecord, PublishStatus } from "@/lib/cms/types";

export default function DynamicModuleAdminPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug ?? "");
  const mod = useMemo(() => getModuleDefinition(slug), [slug]);

  const [entries, setEntries] = useState<CmsEntryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceMode, setSourceMode] = useState<"postgres" | "json-fallback">("postgres");
  const [apiError, setApiError] = useState<string | null>(null);
  const [activeTypeFilter, setActiveTypeFilter] = useState<string>("all");
  const [showRawJson, setShowRawJson] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CmsEntryRecord | null>(null);
  const [entryType, setEntryType] = useState<string>("item");
  const [status, setStatus] = useState<PublishStatus>("published");
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [mediaId, setMediaId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const fetchEntries = useCallback(async () => {
    if (!mod) return;
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch(`/api/cms/modules/${mod.slug}`, { cache: "no-store" });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: CmsEntryRecord[];
        error?: string;
      };
      if (!res.ok || !json.ok || !Array.isArray(json.data)) {
        throw new Error(json.error || `API failed (HTTP ${res.status})`);
      }
      setEntries(json.data);
      setSourceMode("postgres");
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "PostgreSQL API unavailable");
      setSourceMode("json-fallback");
      const fallbackSeeds = getSeedEntriesForModule(mod.slug);
      setEntries(
        fallbackSeeds.map((seed, idx) => ({
          id: -(idx + 1),
          moduleSlug: mod.slug,
          entryType: seed.entryType,
          title: seed.title,
          data: seed.data,
          mediaId: null,
          sortOrder: seed.sortOrder,
          status: "published",
          createdAt: "",
          updatedAt: "",
        })),
      );
    } finally {
      setLoading(false);
    }
  }, [mod]);

  useEffect(() => {
    void fetchEntries();
  }, [fetchEntries]);

  const filteredEntries = useMemo(() => {
    if (activeTypeFilter === "all") return entries;
    return entries.filter((e) => e.entryType === activeTypeFilter);
  }, [entries, activeTypeFilter]);

  if (!mod) {
    return (
      <AdminShell title="Module Not Found">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-600">Unknown CMS module: {slug}</p>
          <a
            href="/admin"
            className="mt-4 inline-block rounded-lg bg-[#16437d] px-4 py-2 text-xs font-semibold text-white"
          >
            Back to Dashboard
          </a>
        </div>
      </AdminShell>
    );
  }

  function openCreate() {
    if (!mod) return;
    if (sourceMode !== "postgres") {
      setFeedback({
        type: "error",
        text: `Cannot add new entries while PostgreSQL is disconnected (${apiError ?? "check .env"}). Verify that DATABASE_URL or PG* settings in .env contain the actual PostgreSQL credentials, then click Retry Connection.`,
      });
      return;
    }
    setEditingEntry(null);
    setEntryType(
      activeTypeFilter !== "all"
        ? activeTypeFilter
        : mod.entryTypes?.[0]?.value ?? "item",
    );
    setStatus("published");
    setMediaId(null);
    const initial: Record<string, unknown> = {};
    for (const f of mod.fields) {
      initial[f.key] = f.type === "boolean" ? false : f.type === "select" ? (f.options?.[0] ?? "") : "";
    }
    setFormData(initial);
    setModalOpen(true);
  }

  function openEdit(entry: CmsEntryRecord) {
    setEditingEntry(entry);
    setEntryType(entry.entryType);
    setStatus(entry.status);
    setMediaId(entry.mediaId);
    setFormData({ ...entry.data });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!mod) return;
    setSaving(true);
    setFeedback(null);

    const derivedTitle = String(
      formData.title ?? formData.name ?? formData.text ?? `${mod.itemLabel}`,
    ).slice(0, 140);

    try {
      const res = await fetch(`/api/cms/modules/${mod.slug}`, {
        method: editingEntry ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingEntry?.id,
          entryType,
          title: derivedTitle,
          data: formData,
          mediaId,
          status,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Save failed");
      }
      setModalOpen(false);
      setFeedback({
        type: "ok",
        text: editingEntry
          ? `Updated ${mod.itemLabel} in PostgreSQL.`
          : `Added new ${mod.itemLabel} to PostgreSQL.`,
      });
      await fetchEntries();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(entry: CmsEntryRecord) {
    if (!mod || sourceMode !== "postgres") return;
    const nextStatus: PublishStatus = entry.status === "published" ? "draft" : "published";
    try {
      const res = await fetch(`/api/cms/modules/${mod.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: entry.id, status: nextStatus }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Update failed");
      await fetchEntries();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    }
  }

  async function handleDelete(entry: CmsEntryRecord) {
    if (!mod || sourceMode !== "postgres") return;
    if (!window.confirm(`Delete "${entry.title}"?`)) return;
    try {
      const res = await fetch(`/api/cms/modules/${mod.slug}?id=${entry.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Delete failed");
      setFeedback({ type: "ok", text: `Deleted "${entry.title}".` });
      await fetchEntries();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Delete failed" });
    }
  }

  async function moveEntry(index: number, direction: -1 | 1) {
    if (!mod || sourceMode !== "postgres" || activeTypeFilter !== "all") return;
    const target = index + direction;
    if (target < 0 || target >= entries.length) return;
    const next = [...entries];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setEntries(next);

    try {
      const res = await fetch(`/api/cms/modules/${mod.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reorder", ids: next.map((x) => x.id) }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Reorder failed");
      await fetchEntries();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Reorder failed" });
      await fetchEntries();
    }
  }

  async function handleResetFromJson() {
    if (!mod) return;
    if (
      !window.confirm(
        `Reset all entries in "${mod.name}" back to ${mod.jsonSource} defaults?`,
      )
    ) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/cms/modules/${mod.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed", overwrite: true }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Reset failed");
      setFeedback({ type: "ok", text: `Reset ${mod.name} from ${mod.jsonSource}.` });
      await fetchEntries();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Reset failed" });
      setLoading(false);
    }
  }

  return (
    <AdminShell
      title={mod.name}
      subtitle={`${mod.description} • Fallback: ${mod.jsonSource}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={mod.routePath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>View Live Page</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => setShowRawJson((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{showRawJson ? "Structured View" : "Inspect JSON"}</span>
          </button>
          <button
            type="button"
            disabled={sourceMode !== "postgres"}
            onClick={() => void handleResetFromJson()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <DatabaseBackup className="h-3.5 w-3.5" />
            <span>Reset from JSON</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16437d] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#10233d]"
          >
            <Plus className="h-4 w-4" />
            <span>Add {mod.itemLabel}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {feedback && (
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {sourceMode === "json-fallback" && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <div>
              <div className="font-bold">PostgreSQL Offline — Previewing `{mod.jsonSource}` Fallback</div>
              <p className="mt-1 text-xs text-amber-900/80">
                Reason: <code className="rounded bg-amber-100 px-1 py-0.5">{apiError}</code>. Configure <code className="rounded bg-amber-100 px-1 py-0.5">DATABASE_URL</code> or the individual <code className="rounded bg-amber-100 px-1 py-0.5">PG*</code> settings in <code className="rounded bg-amber-100 px-1 py-0.5">.env</code> using your actual PostgreSQL password, then click Retry Connection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchEntries()}
              className="rounded-lg bg-amber-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
            >
              Retry Connection
            </button>
          </div>
        )}

        {mod.entryTypes && mod.entryTypes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTypeFilter("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTypeFilter === "all"
                  ? "bg-[#16437d] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              All ({entries.length})
            </button>
            {mod.entryTypes.map((et) => {
              const count = entries.filter((e) => e.entryType === et.value).length;
              return (
                <button
                  key={et.value}
                  type="button"
                  onClick={() => setActiveTypeFilter(et.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeTypeFilter === et.value
                      ? "bg-[#16437d] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {et.label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {showRawJson ? (
          <pre className="max-h-[70vh] overflow-auto rounded-2xl border border-slate-200 bg-slate-950 p-5 text-xs text-emerald-300">
            {JSON.stringify(filteredEntries, null, 2)}
          </pre>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#16437d]" />
            <span>Loading {mod.name}...</span>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
            No entries yet in this module.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEntries.map((entry, idx) => {
              const previewUrl =
                (entry.data.asset as string) ||
                (entry.data.preview as string) ||
                "";
              const summaryText = String(
                entry.data.text ??
                  entry.data.description ??
                  entry.data.quote ??
                  entry.data.role ??
                  entry.data.subtitle ??
                  entry.data.pdf ??
                  "",
              );
              return (
                <article
                  key={entry.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {activeTypeFilter === "all" && sourceMode === "postgres" && (
                      <div className="flex flex-col pt-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => void moveEntry(idx, -1)}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === filteredEntries.length - 1}
                          onClick={() => void moveEntry(idx, 1)}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                      />
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                          {entry.entryType}
                        </span>
                        {Boolean(entry.data.groupTitle) && (
                          <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-[#16437d]">
                            {String(entry.data.groupTitle)}
                          </span>
                        )}
                        <h3 className="truncate text-sm font-bold text-[#10233d]">
                          {entry.title}
                        </h3>
                      </div>
                      {summaryText && (
                        <p className="text-xs text-slate-500 line-clamp-2">{summaryText}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={sourceMode !== "postgres"}
                      onClick={() => void togglePublish(entry)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        entry.status === "published"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      {entry.status === "published" ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3" />
                      )}
                      <span className="capitalize">{entry.status}</span>
                    </button>

                    <button
                      type="button"
                      disabled={sourceMode !== "postgres"}
                      onClick={() => openEdit(entry)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={sourceMode !== "postgres"}
                      onClick={() => void handleDelete(entry)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-[#10233d]">
                {editingEntry ? `Edit ${mod.itemLabel}` : `Add ${mod.itemLabel}`}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {mod.entryTypes && mod.entryTypes.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Entry Type
                  </label>
                  <select
                    value={entryType}
                    onChange={(e) => setEntryType(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {mod.entryTypes.map((et) => (
                      <option key={et.value} value={et.value}>
                        {et.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {mod.fields.map((field) => {
                const val = formData[field.key];
                if (field.type === "image" || field.type === "pdf") {
                  return (
                    <MediaUploaderField
                      key={field.key}
                      label={field.label}
                      value={String(val ?? "")}
                      mediaId={mediaId}
                      moduleSlug={mod.slug}
                      kind={field.type}
                      accept={field.type === "pdf" ? "application/pdf" : "image/*"}
                      onChange={(url, nextMediaId) => {
                        setFormData((prev) => ({ ...prev, [field.key]: url }));
                        if (nextMediaId !== undefined) setMediaId(nextMediaId);
                      }}
                    />
                  );
                }

                if (field.type === "boolean") {
                  return (
                    <label
                      key={field.key}
                      className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, [field.key]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-[#16437d]"
                      />
                      <span>{field.label}</span>
                    </label>
                  );
                }

                if (field.type === "select") {
                  return (
                    <div key={field.key}>
                      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                        {field.label}
                      </label>
                      <select
                        value={String(val ?? field.options?.[0] ?? "")}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      >
                        {(field.options ?? []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                if (field.type === "textarea") {
                  return (
                    <div key={field.key}>
                      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                        {field.label}
                      </label>
                      <textarea
                        rows={3}
                        required={field.required}
                        value={String(val ?? "")}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#16437d] focus:outline-none"
                      />
                    </div>
                  );
                }

                return (
                  <div key={field.key}>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      required={field.required}
                      value={String(val ?? "")}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#16437d] focus:outline-none"
                    />
                  </div>
                );
              })}

              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <label className="text-xs font-semibold text-slate-600">Status:</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PublishStatus)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16437d] px-5 py-2 text-xs font-semibold text-white hover:bg-[#10233d] disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>{editingEntry ? "Update Entry" : "Save to PostgreSQL"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
