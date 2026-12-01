// Unit tests for the health check route (token, rate limit, ok and failing replies). Run with npm run test.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const query = { error: null as unknown, throws: false };
vi.mock("@/lib/supabase/public", () => ({
  getPublicClient: () => ({
    from: () => ({
      select: () => ({
        limit: () => ({
          abortSignal: async () => {
            if (query.throws) throw new Error("fetch failed");
            return { error: query.error };
          },
        }),
      }),
    }),
  }),
}));

const { GET } = await import("./route");

const TOKEN = "a-long-random-health-token-for-tests";
let ip = 0;
const request = (from = `10.0.0.${++ip}`, authorization: string | null = `Bearer ${TOKEN}`) =>
  new Request("http://localhost/api/health", {
    headers: { "x-real-ip": from, ...(authorization === null ? {} : { authorization }) },
  });

describe("GET /api/health", () => {
  beforeEach(() => {
    query.error = null;
    query.throws = false;
    vi.stubEnv("HEALTH_TOKEN", TOKEN);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("refuses a missing token with a bare 401", async () => {
    const res = await GET(request(undefined, null));
    expect(res.status).toBe(401);
    expect(await res.text()).toBe("");
  });

  it("refuses a wrong token, a token in the wrong scheme and a token of another length", async () => {
    for (const header of [`Bearer ${TOKEN}x`, `Bearer wrong`, TOKEN, `Basic ${TOKEN}`, `bearer ${TOKEN}`]) {
      const res = await GET(request(undefined, header));
      expect(res.status).toBe(401);
      expect(await res.text()).toBe("");
    }
  });

  it("refuses every request when no token is configured", async () => {
    vi.stubEnv("HEALTH_TOKEN", "");
    expect((await GET(request())).status).toBe(401);
    expect((await GET(request(undefined, "Bearer "))).status).toBe(401);
  });

  it("does not touch the database before the token is checked", async () => {
    query.throws = true;
    expect((await GET(request(undefined, "Bearer wrong"))).status).toBe(401);
  });

  it("answers ok when the database responds", async () => {
    const res = await GET(request());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("answers failing with 503 when the database returns an error", async () => {
    query.error = { message: "connection refused", code: "PGRST000" };
    const res = await GET(request());
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ status: "failing" });
  });

  it("answers failing when the database cannot be reached at all", async () => {
    query.throws = true;
    const res = await GET(request());
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain("fetch failed");
  });

  it("refuses more than 30 checks a minute from one address", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 31; i++) statuses.push((await GET(request("10.9.9.9"))).status);
    expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
    expect(statuses[30]).toBe(429);
    expect((await GET(request("10.9.9.10"))).status).toBe(200);
  });

  it("counts wrong tokens against the limit too", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 31; i++) statuses.push((await GET(request("10.8.8.8", "Bearer wrong"))).status);
    expect(statuses.slice(0, 30).every((s) => s === 401)).toBe(true);
    expect(statuses[30]).toBe(429);
  });
});
