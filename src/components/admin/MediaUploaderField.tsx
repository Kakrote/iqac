"use client";

import { useRef, useState } from "react";
import { FileText, Image as ImageIcon, Loader2, Upload } from "lucide-react";

const PRESET_BADGES = [
  { label: "NAAC Badge", path: "/assests/badges/naac.png" },
  { label: "WURI Badge", path: "/assests/badges/wuri.png" },
  { label: "Pharmacy Council", path: "/assests/badges/pcoi.png" },
  { label: "Council of India", path: "/assests/badges/coi.png" },
];

export default function MediaUploaderField({
  label,
  value,
  mediaId,
  moduleSlug,
  accept = "image/*",
  kind = "image",
  showBadgePresets = false,
  onChange,
}: {
  label: string;
  value: string;
  mediaId?: number | null;
  moduleSlug: string;
  accept?: string;
  kind?: "image" | "pdf";
  showBadgePresets?: boolean;
  onChange: (nextUrl: string, nextMediaId?: number | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileUpload(file: File) {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("moduleSlug", moduleSlug);

      const res = await fetch("/api/cms/media", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        data?: { id: number; url: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || `Upload failed (HTTP ${res.status})`);
      }
      onChange(json.data.url, json.data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
        {label}
      </label>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
          {value ? (
            kind === "pdf" ? (
              <div className="flex flex-col items-center text-[#16437d]">
                <FileText className="h-6 w-6" />
                <span className="text-[10px] font-bold">PDF</span>
              </div>
            ) : (
              <img src={value} alt={label} className="h-full w-full object-contain p-1" />
            )
          ) : kind === "pdf" ? (
            <FileText className="h-6 w-6 text-slate-300" />
          ) : (
            <ImageIcon className="h-6 w-6 text-slate-300" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16437d] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#10233d] disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploading ? "Uploading to Postgres..." : `Upload ${kind === "pdf" ? "PDF" : "Image"}`}</span>
            </button>

            {mediaId && (
              <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
                Stored in Postgres (#{mediaId})
              </span>
            )}
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value, null)}
            placeholder={kind === "pdf" ? "/naac/document.pdf or upload PDF" : "/assests/badges/... or upload image"}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#16437d] focus:outline-none"
          />
        </div>
      </div>

      {showBadgePresets && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-500">Quick presets:</span>
          {PRESET_BADGES.map((preset) => (
            <button
              key={preset.path}
              type="button"
              onClick={() => onChange(preset.path, null)}
              className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-[#16437d] hover:text-[#16437d]"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
