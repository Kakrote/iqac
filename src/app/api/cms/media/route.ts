import { NextRequest } from "next/server";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";
import { listMediaAssets, saveMediaAsset } from "@/lib/cms/media";

export const dynamic = "force-dynamic";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/svg+xml",
  "image/gif",
  "application/pdf",
]);

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

export async function GET(request: NextRequest) {
  try {
    const moduleSlug = request.nextUrl.searchParams.get("module") ?? undefined;
    const assets = await listMediaAssets(moduleSlug);
    return apiSuccess(assets);
  } catch (error) {
    return apiFailure(error, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const moduleSlug = String(formData.get("moduleSlug") ?? "general");

    if (!(file instanceof File)) {
      return apiFailure(new Error("No file uploaded"), 400);
    }

    if (file.size === 0) {
      return apiFailure(new Error("Uploaded file is empty"), 400);
    }

    if (file.size > MAX_BYTES) {
      return apiFailure(new Error("File exceeds 15 MB upload limit"), 400);
    }

    const mimeType = file.type || "application/octet-stream";
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return apiFailure(
        new Error(`Unsupported file type "${mimeType}". Allowed: PNG, JPG, WEBP, SVG, GIF, PDF.`),
        400,
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const saved = await saveMediaAsset({
      originalName: file.name || "upload",
      mimeType,
      buffer: Buffer.from(arrayBuffer),
      moduleSlug,
    });

    return apiSuccess(saved, 201);
  } catch (error) {
    return apiFailure(error, 503);
  }
}
