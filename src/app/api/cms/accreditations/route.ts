import { NextRequest } from "next/server";
import { createAccreditation, listAccreditations } from "@/lib/cms/accreditations";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";
import type { AccreditationInput } from "@/lib/cms/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const publishedOnly = searchParams.get("published") === "true";
    const category = searchParams.get("category") ?? undefined;
    const search = searchParams.get("search") ?? undefined;

    const items = await listAccreditations({
      publishedOnly,
      category,
      search,
    });
    return apiSuccess(items);
  } catch (error) {
    return apiFailure(error, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<AccreditationInput>;

    if (!body.label?.trim()) {
      return apiFailure(new Error("Accreditation label/title is required"), 400);
    }
    if (!body.asset?.trim()) {
      return apiFailure(new Error("Badge image asset or URL is required"), 400);
    }

    const created = await createAccreditation({
      label: body.label,
      category: body.category,
      grade: body.grade,
      asset: body.asset,
      mediaId: body.mediaId ?? null,
      altText: body.altText,
      description: body.description,
      linkUrl: body.linkUrl,
      sortOrder: body.sortOrder,
      status: body.status,
      isFeatured: body.isFeatured,
    });

    return apiSuccess(created, 201);
  } catch (error) {
    return apiFailure(error, 503);
  }
}
