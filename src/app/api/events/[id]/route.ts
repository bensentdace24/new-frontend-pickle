import { NextRequest, NextResponse } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid event id." }, { status: 400 });
  }
  return proxyLaravelRequest(request, `events/${id}`);
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid event id." }, { status: 400 });
  }
  const body = (await request.json()) as { action?: string; cancel_unfinished_games?: boolean; player_id?: number; match_type?: string; name?: string; skill_level?: string; confirm_duplicate?: boolean };
  if (body.action === "activate") {
    return proxyLaravelRequest(request, `events/${id}/activate`, {});
  }
  if (body.action === "close") {
    return proxyLaravelRequest(request, `events/${id}/close`, {
      cancel_unfinished_games: body.cancel_unfinished_games ?? false,
    });
  }
  if (body.action === "cancel") {
    return proxyLaravelRequest(request, `events/${id}/cancel`, {});
  }
  if (body.action === "clear-queue") {
    return proxyLaravelRequest(request, `events/${id}/queue/clear`, {});
  }
  if (body.action === "check-in" && body.player_id) {
    return proxyLaravelRequest(request, `events/${id}/players/${body.player_id}/check-in`, {
      match_type: body.match_type ?? "doubles",
      skill_level: body.skill_level,
    });
  }
  if (body.action === "quick-check-in" && body.name) {
    return proxyLaravelRequest(request, `events/${id}/check-in`, {
      name: body.name,
      skill_level: body.skill_level,
      match_type: body.match_type ?? "doubles",
      confirm_duplicate: body.confirm_duplicate ?? false,
    });
  }
  if (body.action === "set-skill" && body.player_id && body.skill_level) {
    return proxyLaravelRequest(request, `events/${id}/players/${body.player_id}/skill`, { skill_level: body.skill_level }, "PATCH");
  }
  if (body.action === "start-games") {
    return proxyLaravelRequest(request, `events/${id}/start-games`, {});
  }
  if (body.action === "check-out" && body.player_id) {
    return proxyLaravelRequest(request, `events/${id}/players/${body.player_id}/check-out`, {});
  }
  return NextResponse.json({ error: "Unsupported event action." }, { status: 400 });
}
