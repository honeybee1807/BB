// Checks that a request was sent from this website and not from another site (a forged request).

// CSRF defence on top of SameSite=Lax cookies.
export function isSameOrigin(
  request: Request,
  siteUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL,
): boolean {
  // Browsers label requests coming from other sites; refuse those straight away.
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;

  const origin = request.headers.get("origin");
  if (!origin) return false;

  // Accept this server's own address, plus the public site address when it is set.
  const allowed = [new URL(request.url).origin];
  if (siteUrl) allowed.push(new URL(siteUrl).origin);
  return allowed.includes(origin);
}
