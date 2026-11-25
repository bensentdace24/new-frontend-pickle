import { cookies } from "next/headers";

export const STAFF_TOKEN_COOKIE = "pickleball_staff_token";

export class LaravelApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "LaravelApiError";
  }
}

function getApiBaseUrl(): string {
  const baseUrl = process.env.LARAVEL_API_URL?.trim();
  if (!baseUrl) {
    throw new Error("Set LARAVEL_API_URL to your Laravel API URL.");
  }

  return baseUrl.replace(/\/$/, "");
}

export async function getStaffToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(STAFF_TOKEN_COOKIE)?.value ?? null;
}

export async function requestLaravel<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    authenticated?: boolean;
  } = {},
): Promise<T> {
  const token = options.token === undefined ? await getStaffToken() : options.token;
  if (options.authenticated !== false && !token) {
    throw new LaravelApiError("Please sign in to continue.", 401);
  }

  const response = await fetch(`${getApiBaseUrl()}/${path.replace(/^\//, "")}`, {
    method: options.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as
    | { data?: T; message?: string; errors?: Record<string, string[]> }
    | null;

  if (!response.ok) {
    const validationMessage = payload?.errors
      ? Object.values(payload.errors).flat().join(" ")
      : null;
    throw new LaravelApiError(
      validationMessage || payload?.message || `Request failed (${response.status}).`,
      response.status,
    );
  }

  return (payload && "data" in payload ? payload.data : payload) as T;
}
