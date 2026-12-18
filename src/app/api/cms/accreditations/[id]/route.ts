import { NextRequest } from "next/server";
import {
  deleteAccreditation,
  updateAccreditation,
} from "@/lib/cms/accreditations";
import { apiFailure, apiSuccess } from "@/lib/cms/api-response";
import type { AccreditationInput } from "@/lib/cms/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return apiFailure(new Error("Invalid accreditation id"), 400);
    }

    const body = (await request.json()) as Partial<AccreditationInput>;
    const updated = await updateAccreditation(id, body);
    if (!updated) {
      return apiFailure(new Error("Accreditation not found"), 404);
    }
    return apiSuccess(updated);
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
      return apiFailure(new Error("Invalid accreditation id"), 400);
    }

    const removed = await deleteAccreditation(id);
    if (!removed) {
      return apiFailure(new Error("Accreditation not found"), 404);
    }
    return apiSuccess({ deleted: true, id });
  } catch (error) {
    return apiFailure(error, 503);
  }
}
