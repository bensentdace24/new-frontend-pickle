import { NextRequest, NextResponse } from "next/server";
import { LaravelApiError, requestLaravel, STAFF_TOKEN_COOKIE } from "@/lib/laravel-api";

interface LoginResponse {
  token: string;
  user: { id: number; name: string; email: string };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const result = await requestLaravel<LoginResponse>("auth/login", {
      method: "POST",
      body,
      token: null,
      authenticated: false,
    });
    const response = NextResponse.json({ user: result.user });
    response.cookies.set(STAFF_TOKEN_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return response;
  } catch (error) {
    const status = error instanceof LaravelApiError ? error.status : 500;
    const message = error instanceof Error ? error.message : "Unable to sign in.";
    return NextResponse.json({ error: message }, { status });
  }
}
