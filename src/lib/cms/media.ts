import { dbQuery, logCmsAudit } from "@/lib/db";
import type { MediaAssetMeta } from "./types";

interface MediaRow {
  id: number;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  module_slug: string;
  data?: Buffer;
  created_at: Date | string;
}

function mapMediaMeta(row: MediaRow): MediaAssetMeta {
  return {
    id: row.id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    moduleSlug: row.module_slug,
    url: `/api/cms/media/${row.id}`,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function saveMediaAsset(input: {
  originalName: string;
  mimeType: string;
  buffer: Buffer;
  moduleSlug?: string;
}): Promise<MediaAssetMeta> {
  const res = await dbQuery<MediaRow>(
    `INSERT INTO media_assets (original_name, mime_type, size_bytes, module_slug, data)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, original_name, mime_type, size_bytes, module_slug, created_at`,
    [
      input.originalName,
      input.mimeType,
      input.buffer.byteLength,
      input.moduleSlug ?? "general",
      input.buffer,
    ],
  );
  const meta = mapMediaMeta(res.rows[0]);
  await logCmsAudit(
    meta.moduleSlug,
    "upload",
    `Uploaded "${meta.originalName}" (${Math.round(meta.sizeBytes / 1024)} KB) to PostgreSQL`,
    meta.id,
  );
  return meta;
}

export async function listMediaAssets(moduleSlug?: string): Promise<MediaAssetMeta[]> {
  const params: unknown[] = [];
  const where = moduleSlug && moduleSlug !== "all" ? `WHERE module_slug = $1` : "";
  if (where) params.push(moduleSlug);

  const res = await dbQuery<MediaRow>(
    `SELECT id, original_name, mime_type, size_bytes, module_slug, created_at
     FROM media_assets ${where}
     ORDER BY created_at DESC, id DESC`,
    params,
  );
  return res.rows.map(mapMediaMeta);
}

export async function getMediaAssetBinary(
  id: number,
): Promise<{ originalName: string; mimeType: string; sizeBytes: number; data: Buffer } | null> {
  const res = await dbQuery<MediaRow>(
    `SELECT id, original_name, mime_type, size_bytes, module_slug, data, created_at
     FROM media_assets
     WHERE id = $1`,
    [id],
  );
  const row = res.rows[0];
  if (!row || !row.data) return null;
  return {
    originalName: row.original_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    data: row.data,
  };
}

export async function deleteMediaAsset(id: number): Promise<boolean> {
  const res = await dbQuery<MediaRow>(
    `DELETE FROM media_assets WHERE id = $1 RETURNING id, original_name, module_slug`,
    [id],
  );
  if (!res.rows[0]) return false;
  await logCmsAudit(
    res.rows[0].module_slug,
    "delete-media",
    `Deleted media "${res.rows[0].original_name}"`,
    id,
  );
  return true;
}
