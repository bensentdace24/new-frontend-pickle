import { NextResponse } from "next/server";
import { getStaffToken, requestLaravel, STAFF_TOKEN_COOKIE } from "@/lib/laravel-api";

export async function POST() {
  const token = await getStaffToken();
  if (token) {
    await requestLaravel("auth/logout", { method: "POST", token }).catch(() => null);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(STAFF_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
