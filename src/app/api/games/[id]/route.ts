import { NextRequest, NextResponse } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid game id." }, { status: 400 });
  }
  const body = (await request.json()) as Record<string, unknown>;
  if (body.action === "finish") {
    return proxyLaravelRequest(request, `games/${id}/finish`, {
      team_a_score: body.team_a_score,
      team_b_score: body.team_b_score,
      requeue_player_ids: body.requeue_player_ids,
    }, "POST");
  }

  if (body.action === "score") {
    return proxyLaravelRequest(request, `games/${id}/score`, {
      side: body.side,
      change: body.change,
    }, "POST");
  }

  return NextResponse.json({ error: "Unsupported game action." }, { status: 400 });
}
