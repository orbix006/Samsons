import { NextResponse } from "next/server";

/**
 * Placeholder Route Handler for page/conversion event tracking.
 * POST /api/track
 */
export async function POST() {
  return NextResponse.json(
    { error: "Tracking API is not implemented yet." },
    { status: 501 },
  );
}
