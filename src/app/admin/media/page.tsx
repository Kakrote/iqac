"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { CMS_MODULES } from "@/lib/cms/modules";
import type { MediaAssetMeta } from "@/lib/cms/types";

export default function MediaLibraryPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<MediaAssetMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [moduleFilter, setModuleFilter] = useState("all");
  const [uploadModule, setUploadModule] = useState("accreditations");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = moduleFilter !== "all" ? `?module=${encodeURIComponent(moduleFilter)}` : "";
      const res = await fetch(`/api/cms/media${qs}`, { cache: "no-store" });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: MediaAssetMeta[];
        error?: string;
      };
      if (!res.ok || !json.ok || !Array.isArray(json.data)) {
        throw new Error(json.error || "Unable to fetch media from PostgreSQL");
      }
      setAssets(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PostgreSQL unavailable");
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, [moduleFilter]);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  async function handleUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("moduleSlug", uploadModule);
      const res = await fetch("/api/cms/media", { method: "POST", body: formData });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Upload failed");
      await loadAssets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(asset: MediaAssetMeta) {
    if (!window.confirm(`Delete "${asset.originalName}" from PostgreSQL?`)) return;
    try {
      const res = await fetch(`/api/cms/media/${asset.id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Delete failed");
      await loadAssets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function copyUrl(asset: MediaAssetMeta) {
    void navigator.clipboard?.writeText(asset.url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <AdminShell
      title="PostgreSQL Media Library"
      subtitle="All uploaded images and PDFs stored directly in PostgreSQL (`media_assets` BYTEA)"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadModule}
            onChange={(e) => setUploadModule(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700"
          >
            {CMS_MODULES.map((m) => (
              <option key={m.slug} value={m.slug}>
                Module: {m.shortName}
              </option>
            ))}
          </select>

          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUpload(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16437d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#10233d] disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>Upload File to PostgreSQL</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {error && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {assets.length} Stored Assets
          </span>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Modules</option>
            {CMS_MODULES.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#16437d]" />
            <span>Loading media library...</span>
          </div>
        ) : assets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
            No files uploaded to PostgreSQL yet. Use the upload button above or upload directly inside any CMS module.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {assets.map((asset) => {
              const isPdf = asset.mimeType === "application/pdf";
              return (
                <article
                  key={asset.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white"
                >
                  <div className="flex h-40 items-center justify-center bg-slate-50 p-3">
                    {isPdf ? (
                      <a
                        href={asset.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-col items-center gap-1 text-[#16437d] hover:underline"
                      >
                        <FileText className="h-10 w-10" />
                        <span className="text-xs font-bold">Open PDF</span>
                      </a>
                    ) : (
                      <img
                        src={asset.url}
                        alt={asset.originalName}
                        className="max-h-full max-w-full object-contain"
                      />
                    )}
                  </div>

                  <div className="space-y-2 border-t border-slate-100 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[#10233d]">
                        {asset.originalName}
                      </span>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {(asset.sizeBytes / 1024).toFixed(1)} KB
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>#{asset.id} • {asset.moduleSlug}</span>
                      <span>{new Date(asset.createdAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => copyUrl(asset)}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {copiedId === asset.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy URL</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(asset)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        aria-label={`Delete ${asset.originalName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
