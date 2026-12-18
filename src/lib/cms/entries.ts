import { dbQuery, logCmsAudit, withDbTransaction } from "@/lib/db";
import { getModuleDefinition, getSeedEntriesForModule } from "./modules";
import type { CmsEntryRecord, PublishStatus } from "./types";

interface CmsEntryRow {
  id: number;
  module_slug: string;
  entry_type: string;
  title: string;
  data: Record<string, unknown>;
  media_id: number | null;
  sort_order: number;
  status: string;
  created_at: Date | string;
  updated_at: Date | string;
}

function mapEntryRow(row: CmsEntryRow): CmsEntryRecord {
  return {
    id: row.id,
    moduleSlug: row.module_slug,
    entryType: row.entry_type,
    title: row.title,
    data: row.data ?? {},
    mediaId: row.media_id ?? null,
    sortOrder: row.sort_order ?? 0,
    status: row.status === "draft" ? "draft" : "published",
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function ensureModuleSeeded(moduleSlug: string): Promise<void> {
  const def = getModuleDefinition(moduleSlug);
  if (!def) {
    throw new Error(`Unknown CMS module: ${moduleSlug}`);
  }

  const mod = await dbQuery<{ initialized: boolean }>(
    `SELECT initialized FROM cms_modules WHERE module_slug = $1`,
    [moduleSlug],
  );
  if (mod.rows[0]?.initialized) {
    return;
  }

  await withDbTransaction(async (client) => {
    const existing = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM cms_entries WHERE module_slug = $1`,
      [moduleSlug],
    );
    const count = Number(existing.rows[0]?.count ?? "0");
    if (count === 0) {
      const seeds = getSeedEntriesForModule(moduleSlug);
      for (const seed of seeds) {
        await client.query(
          `INSERT INTO cms_entries
             (module_slug, entry_type, title, data, sort_order, status)
           VALUES ($1, $2, $3, $4::jsonb, $5, 'published')`,
          [moduleSlug, seed.entryType, seed.title, JSON.stringify(seed.data), seed.sortOrder],
        );
      }
    }

    await client.query(
      `INSERT INTO cms_modules (module_slug, title, description, initialized, updated_at)
       VALUES ($1, $2, $3, true, NOW())
       ON CONFLICT (module_slug)
       DO UPDATE SET initialized = true, title = EXCLUDED.title, description = EXCLUDED.description, updated_at = NOW()`,
      [moduleSlug, def.name, def.description],
    );
  });
}

export async function listModuleEntries(
  moduleSlug: string,
  options?: { publishedOnly?: boolean; entryType?: string },
): Promise<CmsEntryRecord[]> {
  await ensureModuleSeeded(moduleSlug);

  const conditions = [`module_slug = $1`];
  const params: unknown[] = [moduleSlug];

  if (options?.publishedOnly) {
    params.push("published");
    conditions.push(`status = $${params.length}`);
  }
  if (options?.entryType && options.entryType !== "all") {
    params.push(options.entryType);
    conditions.push(`entry_type = $${params.length}`);
  }

  const res = await dbQuery<CmsEntryRow>(
    `SELECT * FROM cms_entries
     WHERE ${conditions.join(" AND ")}
     ORDER BY sort_order ASC, id ASC`,
    params,
  );
  return res.rows.map(mapEntryRow);
}

export async function createModuleEntry(
  moduleSlug: string,
  payload: {
    entryType?: string;
    title: string;
    data: Record<string, unknown>;
    mediaId?: number | null;
    status?: PublishStatus;
    sortOrder?: number;
  },
): Promise<CmsEntryRecord> {
  await ensureModuleSeeded(moduleSlug);

  const nextOrder = await dbQuery<{ next_order: number }>(
    `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM cms_entries WHERE module_slug = $1`,
    [moduleSlug],
  );
  const sortOrder = payload.sortOrder ?? nextOrder.rows[0]?.next_order ?? 0;

  const res = await dbQuery<CmsEntryRow>(
    `INSERT INTO cms_entries
       (module_slug, entry_type, title, data, media_id, sort_order, status)
     VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
     RETURNING *`,
    [
      moduleSlug,
      payload.entryType || "item",
      payload.title.trim(),
      JSON.stringify(payload.data ?? {}),
      payload.mediaId ?? null,
      sortOrder,
      payload.status ?? "published",
    ],
  );

  const created = mapEntryRow(res.rows[0]);
  await logCmsAudit(moduleSlug, "create", `Created "${created.title}" in ${moduleSlug}`, created.id);
  return created;
}

export async function updateModuleEntry(
  moduleSlug: string,
  id: number,
  patch: {
    entryType?: string;
    title?: string;
    data?: Record<string, unknown>;
    mediaId?: number | null;
    status?: PublishStatus;
    sortOrder?: number;
  },
): Promise<CmsEntryRecord | null> {
  await ensureModuleSeeded(moduleSlug);

  const existing = await dbQuery<CmsEntryRow>(
    `SELECT * FROM cms_entries WHERE id = $1 AND module_slug = $2`,
    [id, moduleSlug],
  );
  if (!existing.rows[0]) return null;
  const curr = existing.rows[0];

  const res = await dbQuery<CmsEntryRow>(
    `UPDATE cms_entries
     SET entry_type = $1,
         title = $2,
         data = $3::jsonb,
         media_id = $4,
         sort_order = $5,
         status = $6,
         updated_at = NOW()
     WHERE id = $7 AND module_slug = $8
     RETURNING *`,
    [
      patch.entryType ?? curr.entry_type,
      patch.title !== undefined ? patch.title.trim() : curr.title,
      JSON.stringify(patch.data !== undefined ? patch.data : curr.data),
      patch.mediaId !== undefined ? patch.mediaId : curr.media_id,
      patch.sortOrder ?? curr.sort_order,
      patch.status ?? curr.status,
      id,
      moduleSlug,
    ],
  );

  const updated = mapEntryRow(res.rows[0]);
  await logCmsAudit(moduleSlug, "update", `Updated "${updated.title}" in ${moduleSlug}`, updated.id);
  return updated;
}

export async function deleteModuleEntry(moduleSlug: string, id: number): Promise<boolean> {
  await ensureModuleSeeded(moduleSlug);
  const res = await dbQuery<CmsEntryRow>(
    `DELETE FROM cms_entries WHERE id = $1 AND module_slug = $2 RETURNING *`,
    [id, moduleSlug],
  );
  if (!res.rows[0]) return false;
  await logCmsAudit(moduleSlug, "delete", `Deleted "${res.rows[0].title}" from ${moduleSlug}`, id);
  return true;
}

export async function reorderModuleEntries(moduleSlug: string, orderedIds: number[]): Promise<CmsEntryRecord[]> {
  await ensureModuleSeeded(moduleSlug);
  await withDbTransaction(async (client) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await client.query(
        `UPDATE cms_entries SET sort_order = $1, updated_at = NOW() WHERE id = $2 AND module_slug = $3`,
        [i, orderedIds[i], moduleSlug],
      );
    }
  });
  await logCmsAudit(moduleSlug, "reorder", `Reordered ${orderedIds.length} items in ${moduleSlug}`);
  return listModuleEntries(moduleSlug);
}

export async function seedModuleFromJson(moduleSlug: string, overwrite = false): Promise<CmsEntryRecord[]> {
  const def = getModuleDefinition(moduleSlug);
  if (!def) throw new Error(`Unknown CMS module: ${moduleSlug}`);

  await withDbTransaction(async (client) => {
    if (overwrite) {
      await client.query(`DELETE FROM cms_entries WHERE module_slug = $1`, [moduleSlug]);
    }
    const existing = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM cms_entries WHERE module_slug = $1`,
      [moduleSlug],
    );
    if (Number(existing.rows[0]?.count ?? "0") === 0 || overwrite) {
      const seeds = getSeedEntriesForModule(moduleSlug);
      for (const seed of seeds) {
        await client.query(
          `INSERT INTO cms_entries
             (module_slug, entry_type, title, data, sort_order, status)
           VALUES ($1, $2, $3, $4::jsonb, $5, 'published')`,
          [moduleSlug, seed.entryType, seed.title, JSON.stringify(seed.data), seed.sortOrder],
        );
      }
    }
    await client.query(
      `INSERT INTO cms_modules (module_slug, title, description, initialized, updated_at)
       VALUES ($1, $2, $3, true, NOW())
       ON CONFLICT (module_slug)
       DO UPDATE SET initialized = true, updated_at = NOW()`,
      [moduleSlug, def.name, def.description],
    );
  });

  await logCmsAudit(
    moduleSlug,
    "seed",
    overwrite ? `Reset ${moduleSlug} from JSON` : `Seeded ${moduleSlug} from JSON`,
  );
  return listModuleEntries(moduleSlug);
}
