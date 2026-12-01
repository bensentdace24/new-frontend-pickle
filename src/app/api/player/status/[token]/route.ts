import { NextRequest, NextResponse } from "next/server";
import { LaravelApiError, requestLaravel } from "@/lib/laravel-api";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const status = await requestLaravel(`status/${encodeURIComponent(token)}`, {
      token: null,
      authenticated: false,
    });

    return NextResponse.json(status);
  } catch (error) {
    const status = error instanceof LaravelApiError ? error.status : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load queue status." },
      { status },
    );
  }
}
