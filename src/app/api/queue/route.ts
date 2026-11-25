import { NextRequest } from "next/server";
import { proxyLaravelRequest } from "@/lib/laravel-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status");
  return proxyLaravelRequest(request, status === "pending" ? "queue/pending" : "queue");
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Record<string, unknown>;
  const queueEntry = { ...body };
  delete queueEntry.auto_approve;
  return proxyLaravelRequest(
    request,
    body.auto_approve === false ? "queue/self-register" : "queue",
    queueEntry,
  );
}
