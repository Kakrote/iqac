import { NextResponse } from "next/server";
import { checkDatabaseHealth, dbQuery } from "@/lib/db";
import { CMS_MODULES } from "@/lib/cms/modules";

export const dynamic = "force-dynamic";

export async function GET() {
  const health = await checkDatabaseHealth();

  if (!health.connected) {
    return NextResponse.json({
      ok: false,
      db: health,
      fallbackActive: true,
      counts: { accreditations: 0, entries: 0, media: 0, mediaBytes: 0 },
      auditLogs: [],
      modules: CMS_MODULES.map((m) => ({
        slug: m.slug,
        name: m.name,
        group: m.group,
        publishedCount: 0,
        draftCount: 0,
        initialized: false,
      })),
    });
  }

  try {
    const [accCount, entryCount, mediaStats, auditRes, moduleStates, entryBreakdown] =
      await Promise.all([
        dbQuery<{ total: string; published: string }>(
          `SELECT COUNT(*)::text AS total,
                  COUNT(*) FILTER (WHERE status = 'published')::text AS published
           FROM accreditations`,
        ),
        dbQuery<{ total: string }>(`SELECT COUNT(*)::text AS total FROM cms_entries`),
        dbQuery<{ total: string; bytes: string }>(
          `SELECT COUNT(*)::text AS total, COALESCE(SUM(size_bytes), 0)::text AS bytes FROM media_assets`,
        ),
        dbQuery<{
          id: number;
          module_slug: string;
          action: string;
          entity_id: string | null;
          summary: string;
          created_at: Date | string;
        }>(`SELECT id, module_slug, action, entity_id, summary, created_at FROM cms_audit_logs ORDER BY created_at DESC LIMIT 12`),
        dbQuery<{ module_slug: string; initialized: boolean; updated_at: Date | string }>(
          `SELECT module_slug, initialized, updated_at FROM cms_modules`,
        ),
        dbQuery<{ module_slug: string; published: string; draft: string }>(
          `SELECT module_slug,
                  COUNT(*) FILTER (WHERE status = 'published')::text AS published,
                  COUNT(*) FILTER (WHERE status = 'draft')::text AS draft
           FROM cms_entries
           GROUP BY module_slug`,
        ),
      ]);

    const stateMap = new Map(moduleStates.rows.map((r) => [r.module_slug, r]));
    const countMap = new Map(entryBreakdown.rows.map((r) => [r.module_slug, r]));
    const accPublished = Number(accCount.rows[0]?.published ?? "0");
    const accTotal = Number(accCount.rows[0]?.total ?? "0");

    return NextResponse.json({
      ok: true,
      db: health,
      fallbackActive: false,
      counts: {
        accreditations: accTotal,
        entries: Number(entryCount.rows[0]?.total ?? "0"),
        media: Number(mediaStats.rows[0]?.total ?? "0"),
        mediaBytes: Number(mediaStats.rows[0]?.bytes ?? "0"),
      },
      auditLogs: auditRes.rows.map((r) => ({
        id: r.id,
        moduleSlug: r.module_slug,
        action: r.action,
        entityId: r.entity_id,
        summary: r.summary,
        createdAt: new Date(r.created_at).toISOString(),
      })),
      modules: CMS_MODULES.map((m) => {
        const st = stateMap.get(m.slug);
        if (m.slug === "accreditations") {
          return {
            slug: m.slug,
            name: m.name,
            group: m.group,
            publishedCount: accPublished,
            draftCount: Math.max(0, accTotal - accPublished),
            initialized: Boolean(st?.initialized),
            updatedAt: st?.updated_at ? new Date(st.updated_at).toISOString() : null,
          };
        }
        const counts = countMap.get(m.slug);
        return {
          slug: m.slug,
          name: m.name,
          group: m.group,
          publishedCount: Number(counts?.published ?? "0"),
          draftCount: Number(counts?.draft ?? "0"),
          initialized: Boolean(st?.initialized),
          updatedAt: st?.updated_at ? new Date(st.updated_at).toISOString() : null,
        };
      }),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        db: {
          connected: false,
          latencyMs: null,
          database: null,
          error: error instanceof Error ? error.message : "Health query failed",
        },
        fallbackActive: true,
        counts: { accreditations: 0, entries: 0, media: 0, mediaBytes: 0 },
        auditLogs: [],
        modules: [],
      },
      { status: 503 },
    );
  }
}
