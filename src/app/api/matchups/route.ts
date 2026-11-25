import { NextRequest } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return proxyLaravelRequest(request, "matchups");
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Record<string, unknown>;
  const matchup = { ...body };
  delete matchup.mode;
  return proxyLaravelRequest(
    request,
    body.mode === "smart" ? "matchups/smart" : "matchups",
    matchup,
  );
}
