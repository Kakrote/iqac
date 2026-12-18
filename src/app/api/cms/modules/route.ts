import { CMS_MODULES } from "@/lib/cms/modules";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";
import { checkDatabaseHealth, dbQuery } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const health = await checkDatabaseHealth();
    if (!health.connected) {
      return apiFailure(new Error(health.error ?? "PostgreSQL disconnected"), 503);
    }

    const [accRes, entriesRes] = await Promise.all([
      dbQuery<{ total: string; published: string }>(
        `SELECT COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE status = 'published')::text AS published
         FROM accreditations`,
      ),
      dbQuery<{ module_slug: string; total: string; published: string }>(
        `SELECT module_slug,
                COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE status = 'published')::text AS published
         FROM cms_entries
         GROUP BY module_slug`,
      ),
    ]);

    const counts = new Map(entriesRes.rows.map((r) => [r.module_slug, r]));
    const modules = CMS_MODULES.map((m) => {
      if (m.slug === "accreditations") {
        return {
          ...m,
          totalCount: Number(accRes.rows[0]?.total ?? "0"),
          publishedCount: Number(accRes.rows[0]?.published ?? "0"),
        };
      }
      const c = counts.get(m.slug);
      return {
        ...m,
        totalCount: Number(c?.total ?? "0"),
        publishedCount: Number(c?.published ?? "0"),
      };
    });

    return apiSuccess(modules);
  } catch (error) {
    return apiFailure(error, 503);
  }
}
