import { NextRequest } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return Response.json({ error: "Invalid event id." }, { status: 400 });
  }
  const query = new URL(request.url).searchParams.toString();
  return proxyLaravelRequest(request, `events/${id}/games${query ? `?${query}` : ""}`);
}
