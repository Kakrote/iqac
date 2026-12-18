import { NextRequest, NextResponse } from "next/server";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";
import { deleteMediaAsset, getMediaAssetBinary } from "@/lib/cms/media";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid media id" }, { status: 400 });
    }

    const asset = await getMediaAssetBinary(id);
    if (!asset) {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(asset.data), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Length": String(asset.sizeBytes),
        "Content-Disposition": `inline; filename="${encodeURIComponent(asset.originalName)}"`,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    return apiFailure(error, 503);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return apiFailure(new Error("Invalid media id"), 400);
    }

    const deleted = await deleteMediaAsset(id);
    if (!deleted) {
      return apiFailure(new Error("Media asset not found"), 404);
    }
    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiFailure(error, 503);
  }
}
