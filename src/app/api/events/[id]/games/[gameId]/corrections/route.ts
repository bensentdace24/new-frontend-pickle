import { NextRequest } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

type RouteContext = { params: Promise<{ id: string; gameId: string }> };

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id, gameId } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(gameId)) {
    return Response.json({ error: "Invalid event or game id." }, { status: 400 });
  }
  return proxyLaravelRequest(request, `events/${id}/games/${gameId}/corrections`);
}
