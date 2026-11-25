import { NextRequest, NextResponse } from "next/server";
import { getStaffToken, LaravelApiError, requestLaravel } from "@/lib/laravel-api";

export async function proxyLaravelRequest(
  request: NextRequest,
  path: string,
  bodyOverride?: unknown,
  methodOverride?: string,
): Promise<NextResponse> {
  const token = await getStaffToken();
  if (!token) {
    return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
  }

  try {
    const body = bodyOverride ?? (request.method === "GET" || request.method === "DELETE" ? undefined : await request.json());
    const result = await requestLaravel(path, {
      method: methodOverride ?? request.method,
      body,
      token,
    });
    return NextResponse.json(result);
  } catch (error) {
    const status = error instanceof LaravelApiError ? error.status : 500;
    const message = error instanceof Error ? error.message : "The Laravel API request failed.";
    return NextResponse.json({ error: message }, { status });
  }
}

