import { NextRequest } from "next/server";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";
import {
  createModuleEntry,
  deleteModuleEntry,
  listModuleEntries,
  reorderModuleEntries,
  seedModuleFromJson,
  updateModuleEntry,
} from "@/lib/cms/entries";
import { getModuleDefinition } from "@/lib/cms/modules";
import type { PublishStatus } from "@/lib/cms/types";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const def = getModuleDefinition(slug);
    if (!def) {
      return apiFailure(new Error(`Unknown module: ${slug}`), 404);
    }
    const publishedOnly = request.nextUrl.searchParams.get("published") === "true";
    const entryType = request.nextUrl.searchParams.get("entryType") ?? undefined;
    const entries = await listModuleEntries(slug, { publishedOnly, entryType });
    return apiSuccess(entries);
  } catch (error) {
    return apiFailure(error, 503);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const def = getModuleDefinition(slug);
    if (!def) {
      return apiFailure(new Error(`Unknown module: ${slug}`), 404);
    }
    const body = (await request.json()) as {
      entryType?: string;
      title?: string;
      data?: Record<string, unknown>;
      mediaId?: number | null;
      status?: PublishStatus;
      sortOrder?: number;
    };

    const inferredTitle =
      body.title?.trim() ||
      String(
        body.data?.title ??
          body.data?.name ??
          body.data?.text ??
          `${def.itemLabel} ${Date.now()}`,
      ).slice(0, 120);

    const created = await createModuleEntry(slug, {
      entryType: body.entryType ?? def.entryTypes?.[0]?.value ?? "item",
      title: inferredTitle,
      data: body.data ?? {},
      mediaId: body.mediaId ?? null,
      status: body.status ?? "published",
      sortOrder: body.sortOrder,
    });

    return apiSuccess(created, 201);
  } catch (error) {
    return apiFailure(error, 503);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const def = getModuleDefinition(slug);
    if (!def) {
      return apiFailure(new Error(`Unknown module: ${slug}`), 404);
    }

    const body = (await request.json()) as {
      action?: string;
      ids?: number[];
      id?: number;
      entryType?: string;
      title?: string;
      data?: Record<string, unknown>;
      mediaId?: number | null;
      status?: PublishStatus;
      sortOrder?: number;
    };

    if (body.action === "reorder") {
      if (!Array.isArray(body.ids)) {
        return apiFailure(new Error("ids array required for reorder"), 400);
      }
      const items = await reorderModuleEntries(slug, body.ids);
      return apiSuccess(items);
    }

    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return apiFailure(new Error("Valid entry id is required"), 400);
    }

    const updated = await updateModuleEntry(slug, id, {
      entryType: body.entryType,
      title: body.title,
      data: body.data,
      mediaId: body.mediaId,
      status: body.status,
      sortOrder: body.sortOrder,
    });

    if (!updated) {
      return apiFailure(new Error("Entry not found"), 404);
    }
    return apiSuccess(updated);
  } catch (error) {
    return apiFailure(error, 503);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const def = getModuleDefinition(slug);
    if (!def) {
      return apiFailure(new Error(`Unknown module: ${slug}`), 404);
    }

    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      overwrite?: boolean;
    };

    if (body.action === "seed") {
      const items = await seedModuleFromJson(slug, Boolean(body.overwrite));
      return apiSuccess(items);
    }
    return apiFailure(new Error("Unsupported action"), 400);
  } catch (error) {
    return apiFailure(error, 503);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const def = getModuleDefinition(slug);
    if (!def) {
      return apiFailure(new Error(`Unknown module: ${slug}`), 404);
    }
    const id = Number(request.nextUrl.searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return apiFailure(new Error("Valid id query parameter is required"), 400);
    }
    const deleted = await deleteModuleEntry(slug, id);
    if (!deleted) {
      return apiFailure(new Error("Entry not found"), 404);
    }
    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiFailure(error, 503);
  }
}
