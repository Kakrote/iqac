import { NextRequest } from "next/server";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";
import { seedAccreditationsFromJson } from "@/lib/cms/accreditations";
import { seedModuleFromJson } from "@/lib/cms/entries";
import { CMS_MODULES } from "@/lib/cms/modules";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { overwrite?: boolean };
    const overwrite = Boolean(body.overwrite);

    const results: Record<string, number> = {};
    const acc = await seedAccreditationsFromJson(overwrite);
    results.accreditations = acc.length;

    for (const mod of CMS_MODULES) {
      if (mod.slug === "accreditations") continue;
      const entries = await seedModuleFromJson(mod.slug, overwrite);
      results[mod.slug] = entries.length;
    }

    return apiSuccess({ seeded: results });
  } catch (error) {
    return apiFailure(error, 503);
  }
}
