import { NextResponse } from "next/server";

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(
    {
      ok: true,
      source: "postgres",
      data,
    },
    { status },
  );
}

export function apiFailure(error: unknown, status = 503) {
  const message =
    error instanceof Error ? error.message : "CMS database request failed";
  return NextResponse.json(
    {
      ok: false,
      source: "error",
      fallbackSuggested: true,
      error: message,
    },
    { status },
  );
}
