export function GET(): Response {
  return new Response("OK", {
    headers: { "Cache-Control": "no-store" },
  });
}
