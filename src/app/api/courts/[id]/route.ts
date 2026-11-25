import { NextRequest, NextResponse } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid court id." }, { status: 400 });
  }
  const body = (await request.json()) as { status?: string };
  if (body.status !== "available" && body.status !== "maintenance") {
    return NextResponse.json({ error: "Choose an available or maintenance status." }, { status: 400 });
  }

  return proxyLaravelRequest(request, `courts/${id}/status`, body);
}
