// API: GET /api/health. The keep-alive check cron-job.org calls: answers ok while the database responds.
// Needs the HEALTH_TOKEN sent as "Authorization: Bearer <token>".

import { createHash, timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env.server";
import { json } from "@/lib/http";
import { getClientIp } from "@/lib/security/client-info";
import { getPublicClient } from "@/lib/supabase/public";

const MAX_PER_MINUTE = 30;
// In memory rather than in the database, so the limit still holds while the database is down.
const hits = new Map<string, { count: number; resetAt: number }>();

// At most 30 checks a minute from one address; old counts are dropped if the list gets large.
function allowed(ip: string, now: number): boolean {
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (hits.size >= 5000) hits.clear();
    hits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= MAX_PER_MINUTE;
}

const digest = (value: string) => createHash("sha256").update(value).digest();

// Hashing first gives equal lengths, so the comparison takes the same time for any guess.
function authorised(request: Request): boolean {
  const token = serverEnv.healthToken;
  const header = request.headers.get("authorization") ?? "";
  if (!token || !header.startsWith("Bearer ")) return false;
  return timingSafeEqual(digest(header.slice(7)), digest(token));
}

// Order: rate limit, then the token, then one tiny database query with a 3-second limit.
export async function GET(request: Request) {
  if (!allowed(getClientIp(request.headers), Date.now())) {
    return Response.json(
      { status: "rate_limited" },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } },
    );
  }
  if (!authorised(request)) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const { error } = await getPublicClient()
      .from("regions")
      .select("id", { head: true })
      .limit(1)
      .abortSignal(AbortSignal.timeout(3000));
    if (!error) return json({ status: "ok" });
  } catch {}
  return json({ status: "failing" }, 503);
}
