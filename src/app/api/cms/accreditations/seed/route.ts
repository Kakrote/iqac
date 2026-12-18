import { NextRequest } from "next/server";
import { seedAccreditationsFromJson } from "@/lib/cms/accreditations";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { overwrite?: boolean };
    const items = await seedAccreditationsFromJson(Boolean(body.overwrite));
    return apiSuccess(items);
  } catch (error) {
    return apiFailure(error, 503);
  }
}
