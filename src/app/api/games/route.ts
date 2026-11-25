import { NextRequest } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status");
  const backendStatus = status === "finished" ? "completed" : status;
  const query = backendStatus ? `?status=${encodeURIComponent(backendStatus)}` : "";
  return proxyLaravelRequest(request, `games${query}`);
}

export async function POST(request: NextRequest) {
  return proxyLaravelRequest(request, "games");
}
