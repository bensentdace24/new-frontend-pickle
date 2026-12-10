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

  if (body.action === "substitute") {
    return proxyLaravelRequest(request, `games/${id}/substitutions`, {
      outgoing_player_id: body.outgoing_player_id,
      incoming_queue_id: body.incoming_queue_id,
      continue_if_started: body.continue_if_started ?? false,
      reason: body.reason,
    }, "POST");
  }

  if (body.action === "cancel") {
    return proxyLaravelRequest(request, `games/${id}/cancel`, {}, "POST");
  }

  return NextResponse.json({ error: "Unsupported game action." }, { status: 400 });
}
