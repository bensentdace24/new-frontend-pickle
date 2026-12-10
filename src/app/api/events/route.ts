import { NextRequest } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return proxyLaravelRequest(request, `events${request.nextUrl.search}`);
}

export async function POST(request: NextRequest) {
  return proxyLaravelRequest(request, "events");
}
