import { NextRequest, NextResponse } from "next/server";
import { getStaffToken, LaravelApiError } from "@/lib/laravel-api";
import { loadDashboardSnapshot } from "@/lib/dashboard-loader";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const token = await getStaffToken();
    if (!token) {
      return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
    }

    const includeDetails = request.nextUrl.searchParams.get("details") === "1";
    const eventIdValue = request.nextUrl.searchParams.get("event_id");
    const eventId = eventIdValue && /^\d+$/.test(eventIdValue) ? Number(eventIdValue) : null;
    return NextResponse.json(await loadDashboardSnapshot(token, includeDetails, eventId));
  } catch (err) {
    const status = err instanceof LaravelApiError ? err.status : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load dashboard" },
      { status },
    );
  }
}
