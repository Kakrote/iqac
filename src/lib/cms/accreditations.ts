import siteData from "@/data/site.json";
import { dbQuery, logCmsAudit, withDbTransaction } from "@/lib/db";
import type {
  AccreditationCategory,
  AccreditationInput,
  AccreditationRecord,
  PublishStatus,
} from "./types";

interface AccreditationRow {
  id: number;
  label: string;
  category: string;
  grade: string;
  asset: string;
  media_id: number | null;
  alt_text: string;
  description: string;
  link_url: string;
  sort_order: number;
  status: string;
  is_featured: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

function mapRow(row: AccreditationRow): AccreditationRecord {
  return {
    id: row.id,
    label: row.label,
    category: (row.category as AccreditationCategory) || "Accreditation",
    grade: row.grade ?? "",
    asset: row.asset,
    mediaId: row.media_id ?? null,
    altText: row.alt_text ?? "",
    description: row.description ?? "",
    linkUrl: row.link_url ?? "",
    sortOrder: row.sort_order ?? 0,
    status: row.status === "draft" ? "draft" : "published",
    isFeatured: Boolean(row.is_featured),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function inferCategory(label: string): AccreditationCategory {
  const lower = label.toLowerCase();
  if (lower.includes("wuri") || lower.includes("nirf") || lower.includes("rank")) return "Ranking";
  if (lower.includes("council") || lower.includes("approval")) return "Approval";
  return "Accreditation";
}

async function ensureAccreditationsSeeded(): Promise<void> {
  const mod = await dbQuery<{ initialized: boolean }>(
    `SELECT initialized FROM cms_modules WHERE module_slug = 'accreditations'`,
  );

  if (mod.rows[0]?.initialized) {
    return;
  }

  await withDbTransaction(async (client) => {
    const existing = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM accreditations`,
    );
    const count = Number(existing.rows[0]?.count ?? "0");

    if (count === 0) {
      const badges = siteData.accreditation.badges;
      for (let i = 0; i < badges.length; i++) {
        const b = badges[i];
        await client.query(
          `INSERT INTO accreditations
             (label, category, grade, asset, alt_text, description, link_url, sort_order, status, is_featured)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'published', $9)`,
          [
            b.label,
            inferCategory(b.label),
            "",
            b.asset,
            b.label,
            "",
            "",
            i,
            i === badges.length - 1,
          ],
        );
      }
    }

    await client.query(
      `INSERT INTO cms_modules (module_slug, title, description, initialized, updated_at)
       VALUES ('accreditations', 'Accreditations & Rankings', 'Homepage accreditation & ranking badges', true, NOW())
       ON CONFLICT (module_slug)
       DO UPDATE SET initialized = true, updated_at = NOW()`,
    );
  });
}

export async function listAccreditations(options?: {
  publishedOnly?: boolean;
  category?: string;
  search?: string;
}): Promise<AccreditationRecord[]> {
  await ensureAccreditationsSeeded();

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (options?.publishedOnly) {
    params.push("published");
    conditions.push(`status = $${params.length}`);
  }
  if (options?.category && options.category !== "all") {
    params.push(options.category);
    conditions.push(`category = $${params.length}`);
  }
  if (options?.search?.trim()) {
    params.push(`%${options.search.trim()}%`);
    conditions.push(`(label ILIKE $${params.length} OR grade ILIKE $${params.length} OR description ILIKE $${params.length})`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await dbQuery<AccreditationRow>(
    `SELECT * FROM accreditations ${whereClause} ORDER BY sort_order ASC, id ASC`,
    params,
  );

  return result.rows.map(mapRow);
}

export async function createAccreditation(
  input: AccreditationInput,
): Promise<AccreditationRecord> {
  await ensureAccreditationsSeeded();

  const nextOrderRes = await dbQuery<{ next_order: number }>(
    `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM accreditations`,
  );
  const sortOrder = input.sortOrder ?? nextOrderRes.rows[0]?.next_order ?? 0;

  const result = await dbQuery<AccreditationRow>(
    `INSERT INTO accreditations
       (label, category, grade, asset, media_id, alt_text, description, link_url, sort_order, status, is_featured)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      input.label.trim(),
      input.category ?? "Accreditation",
      (input.grade ?? "").trim(),
      input.asset.trim(),
      input.mediaId ?? null,
      (input.altText || input.label).trim(),
      (input.description ?? "").trim(),
      (input.linkUrl ?? "").trim(),
      sortOrder,
      input.status ?? "published",
      Boolean(input.isFeatured),
    ],
  );

  const created = mapRow(result.rows[0]);
  await logCmsAudit("accreditations", "create", `Added accreditation "${created.label}"`, created.id);
  return created;
}

export async function updateAccreditation(
  id: number,
  patch: Partial<AccreditationInput> & { status?: PublishStatus },
): Promise<AccreditationRecord | null> {
  await ensureAccreditationsSeeded();

  const existing = await dbQuery<AccreditationRow>(
    `SELECT * FROM accreditations WHERE id = $1`,
    [id],
  );
  if (!existing.rows[0]) return null;
  const curr = existing.rows[0];

  const result = await dbQuery<AccreditationRow>(
    `UPDATE accreditations
     SET label = $1,
         category = $2,
         grade = $3,
         asset = $4,
         media_id = $5,
         alt_text = $6,
         description = $7,
         link_url = $8,
         sort_order = $9,
         status = $10,
         is_featured = $11,
         updated_at = NOW()
     WHERE id = $12
     RETURNING *`,
    [
      patch.label !== undefined ? patch.label.trim() : curr.label,
      patch.category ?? curr.category,
      patch.grade !== undefined ? patch.grade.trim() : curr.grade,
      patch.asset !== undefined ? patch.asset.trim() : curr.asset,
      patch.mediaId !== undefined ? patch.mediaId : curr.media_id,
      patch.altText !== undefined ? patch.altText.trim() : curr.alt_text,
      patch.description !== undefined ? patch.description.trim() : curr.description,
      patch.linkUrl !== undefined ? patch.linkUrl.trim() : curr.link_url,
      patch.sortOrder ?? curr.sort_order,
      patch.status ?? curr.status,
      patch.isFeatured !== undefined ? patch.isFeatured : curr.is_featured,
      id,
    ],
  );

  const updated = mapRow(result.rows[0]);
  await logCmsAudit("accreditations", "update", `Updated accreditation "${updated.label}"`, updated.id);
  return updated;
}

export async function deleteAccreditation(id: number): Promise<boolean> {
  await ensureAccreditationsSeeded();
  const result = await dbQuery<AccreditationRow>(
    `DELETE FROM accreditations WHERE id = $1 RETURNING *`,
    [id],
  );
  if (!result.rows[0]) return false;
  await logCmsAudit("accreditations", "delete", `Deleted accreditation "${result.rows[0].label}"`, id);
  return true;
}

export async function reorderAccreditations(orderedIds: number[]): Promise<AccreditationRecord[]> {
  await ensureAccreditationsSeeded();
  await withDbTransaction(async (client) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await client.query(
        `UPDATE accreditations SET sort_order = $1, updated_at = NOW() WHERE id = $2`,
        [i, orderedIds[i]],
      );
    }
  });
  await logCmsAudit("accreditations", "reorder", `Reordered ${orderedIds.length} accreditation items`);
  return listAccreditations();
}

export async function seedAccreditationsFromJson(overwrite = false): Promise<AccreditationRecord[]> {
  await withDbTransaction(async (client) => {
    if (overwrite) {
      await client.query(`DELETE FROM accreditations`);
    }
    const existing = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM accreditations`,
    );
    if (Number(existing.rows[0]?.count ?? "0") === 0 || overwrite) {
      const badges = siteData.accreditation.badges;
      for (let i = 0; i < badges.length; i++) {
        const b = badges[i];
        await client.query(
          `INSERT INTO accreditations
             (label, category, grade, asset, alt_text, description, link_url, sort_order, status, is_featured)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'published', $9)`,
          [
            b.label,
            inferCategory(b.label),
            "",
            b.asset,
            b.label,
            "",
            "",
            i,
            i === badges.length - 1,
          ],
        );
      }
    }
    await client.query(
      `INSERT INTO cms_modules (module_slug, title, description, initialized, updated_at)
       VALUES ('accreditations', 'Accreditations & Rankings', 'Homepage accreditation & ranking badges', true, NOW())
       ON CONFLICT (module_slug)
       DO UPDATE SET initialized = true, updated_at = NOW()`,
    );
  });
  await logCmsAudit(
    "accreditations",
    "seed",
    overwrite ? "Reset accreditations from site.json" : "Seeded accreditations from site.json",
  );
  return listAccreditations();
}
