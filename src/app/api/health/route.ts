import { getStaffToken, LaravelApiError, requestLaravel } from "@/lib/laravel-api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const token = await getStaffToken();
    if (!token) {
      return Response.json({ ok: false }, { status: 401 });
    }
    await requestLaravel("auth/me", { token });
    return Response.json({ ok: true });
  } catch (error) {
    const status = error instanceof LaravelApiError ? error.status : 500;
    return Response.json({ ok: false }, { status });
  }
}
