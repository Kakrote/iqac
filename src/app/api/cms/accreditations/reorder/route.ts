import { NextRequest } from "next/server";
import { reorderAccreditations } from "@/lib/cms/accreditations";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { ids?: unknown };
    if (!Array.isArray(body.ids) || !body.ids.every((n) => typeof n === "number")) {
      return apiFailure(new Error("ids array of numbers is required"), 400);
    }
    const items = await reorderAccreditations(body.ids);
    return apiSuccess(items);
  } catch (error) {
    return apiFailure(error, 503);
  }
}
