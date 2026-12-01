import "server-only";
// Small helpers for API routes: send a JSON reply, standard error replies, and read a JSON request safely.

// Every reply is marked no-store so browsers and proxies never keep a copy.
export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

// detail stays in the server logs, never in the response
export const responses = {
  forbiddenOrigin: () => json({ ok: false, error: "Request blocked." }, 403),
  badRequest: (message = "Please check the form and try again.") => json({ ok: false, error: message }, 400),
  serverError: () =>
    json({ ok: false, error: "Sorry, we couldn't do that just now. Please try again in a minute." }, 500),
};

// Reads the request body as JSON. Anything that isn't JSON, is too large or won't parse gives undefined,
// which the validation step then refuses.
export async function readJsonBody(request: Request, maxBytes = 10_000): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) return undefined;
  const text = await request.text();
  if (text.length > maxBytes) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
