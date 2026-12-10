import { NextRequest, NextResponse } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid queue id." }, { status: 400 });
  }
  const body = (await request.json()) as { action?: string; player_id?: number; event_id?: number };
  const paths: Record<string, string> = {
    approve: `queue/${id}/approve`,
    reject: `queue/${id}/reject`,
    link: `queue/${id}/link-player`,
  };
  const path = body.action ? paths[body.action] : undefined;
  if (!path) {
    return NextResponse.json({ error: "Unsupported queue action." }, { status: 400 });
  }

  return proxyLaravelRequest(
    request,
    path,
    body.action === "link" ? { player_id: body.player_id } : body.action === "approve" ? { event_id: body.event_id } : {},
    "POST",
  );
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid queue id." }, { status: 400 });
  }
  return proxyLaravelRequest(request, `queue/${id}/cancel`, {}, "POST");
}
