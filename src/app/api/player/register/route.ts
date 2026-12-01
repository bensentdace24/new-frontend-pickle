import { NextRequest, NextResponse } from "next/server";
import { LaravelApiError, requestLaravel } from "@/lib/laravel-api";
import type { PlayerSelfRegistration } from "@/types/pickleball";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as PlayerSelfRegistration;
    const result = await requestLaravel("queue/self-register", {
      method: "POST",
      body,
      token: null,
      authenticated: false,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const status = error instanceof LaravelApiError ? error.status : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Registration failed." },
      { status },
    );
  }
}
