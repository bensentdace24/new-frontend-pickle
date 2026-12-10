import { NextRequest, NextResponse } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid matchup id." }, { status: 400 });
  }
  const body = (await request.json()) as { action?: string; court_id?: number; event_id?: number };
  if (body.action === "start") {
    return proxyLaravelRequest(request, `matchups/${id}/start`, { court_id: body.court_id, event_id: body.event_id });
  }
  if (body.action === "cancel") {
    return proxyLaravelRequest(request, `matchups/${id}/cancel`, {});
  }
  return NextResponse.json({ error: "Unsupported matchup action." }, { status: 400 });
}
