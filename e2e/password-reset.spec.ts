// Forgot password: asking for a reset link and using it, run against the e2e server and the test project.
import { expect, test } from "@playwright/test";
import { hashInviteToken, newInviteToken } from "../src/lib/security/invite-token";
import { admin, apiAs, auditRows, cleanup, createUser, password, type TestUser } from "./support";

test.describe.configure({ mode: "serial" });

const newPassword = "a quiet weekend in the berg";
const UNUSABLE = /can't be used/;

let team: TestUser;
let inactive: TestUser;

// Stands in for the email: saves a link the test knows the code for, as the real email would carry.
async function plantLink(userId: string, expired = false): Promise<string> {
  const { token, hash } = newInviteToken();
  const { data } = await admin
    .from("password_resets")
    .insert({ user_id: userId, token_hash: hash })
    .select("id")
    .single();
  if (expired) {
    await admin
      .from("password_resets")
      .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
      .eq("id", data!.id);
  }
  return token;
}

const signInWith = async (email: string, pw: string) =>
  (await (await apiAs()).post("/api/admin/login", { data: { email, password: pw } })).status();

const linksFor = async (userId: string) =>
  (await admin.from("password_resets").select("id").eq("user_id", userId).is("used_at", null)).data ?? [];

test.beforeAll(async () => {
  team = await createUser("reset-team", { role: "team_member", fullName: "Reset Team" });
  inactive = await createUser("reset-inactive", { role: "team_member", isActive: false });
});

test.afterAll(async () => {
  await admin.from("password_resets").delete().in("user_id", [team.id, inactive.id]);
  await cleanup();
});

test("the forgot and reset pages open for signed-out visitors", async () => {
  const guest = await apiAs();
  expect((await guest.get("/admin/forgot-password")).status()).toBe(200);
  expect((await guest.get("/admin/reset-password")).status()).toBe(200);
});

test("asking for a link gives the same reply for a team member and an unknown email", async () => {
  const api = await apiAs();
  const known = await api.post("/api/admin/password/forgot", { data: { email: team.email.toUpperCase() } });
  const unknown = await api.post("/api/admin/password/forgot", { data: { email: "nobody-here@test.local" } });
  expect(known.status()).toBe(200);
  expect(unknown.status()).toBe(200);
  expect(await known.json()).toEqual(await unknown.json());
  // The link is saved just after the reply, so wait for it.
  await expect.poll(async () => (await linksFor(team.id)).length).toBe(1);
  expect(await auditRows({ actorId: team.id, action: "password.reset_request" })).toBeGreaterThan(0);
});

test("a switched-off member gets no link", async () => {
  const res = await (await apiAs()).post("/api/admin/password/forgot", { data: { email: inactive.email } });
  expect(res.status()).toBe(200);
  // give the background step time to finish before checking nothing was saved
  await new Promise((resolve) => setTimeout(resolve, 1500));
  expect(await linksFor(inactive.id)).toEqual([]);
});

test("asking for links is limited per visitor address", async () => {
  const api = await apiAs();
  const statuses = [];
  for (let i = 0; i < 6; i++) {
    statuses.push(
      (await api.post("/api/admin/password/forgot", { data: { email: `limit-${i}@test.local` } })).status(),
    );
  }
  expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
  expect(statuses[5]).toBe(429);
});

test("a reset link changes the password once, and the old password stops working", async () => {
  const token = await plantLink(team.id);
  const api = await apiAs();
  const res = await api.post("/api/admin/password/reset", { data: { token, password: newPassword } });
  expect(res.status(), await res.text()).toBe(200);
  expect(await auditRows({ actorId: team.id, action: "password.reset" })).toBeGreaterThan(0);

  expect(await signInWith(team.email, password)).toBe(401);
  expect(await signInWith(team.email, newPassword)).toBe(200);

  const again = await api.post("/api/admin/password/reset", { data: { token, password: "another long password" } });
  expect(again.status()).toBe(400);
  expect((await again.json()).error).toMatch(UNUSABLE);
});

test("expired links, made-up codes and switched-off members are refused", async () => {
  const api = await apiAs();
  const expired = await plantLink(team.id, true);
  const off = await plantLink(inactive.id);
  for (const token of [expired, off, newInviteToken().token]) {
    const res = await api.post("/api/admin/password/reset", { data: { token, password: "a different long one" } });
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toMatch(UNUSABLE);
  }
  expect(await signInWith(team.email, newPassword)).toBe(200);
});

test("a short password or extra fields are refused before the link is used", async () => {
  const token = await plantLink(team.id);
  const api = await apiAs();
  expect((await api.post("/api/admin/password/reset", { data: { token, password: "short" } })).status()).toBe(400);
  expect(
    (await api.post("/api/admin/password/reset", { data: { token, password: newPassword, userId: team.id } })).status(),
  ).toBe(400);
  // The link is still unused, so it can be tried again with a proper password.
  const { data } = await admin
    .from("password_resets")
    .select("used_at")
    .eq("token_hash", hashInviteToken(token))
    .single();
  expect(data?.used_at).toBeNull();
});

test("reset routes refuse a request from another site", async () => {
  const api = await apiAs();
  const headers = { origin: "https://evil.example" };
  expect((await api.post("/api/admin/password/forgot", { data: { email: team.email }, headers })).status()).toBe(403);
  expect(
    (
      await api.post("/api/admin/password/reset", { data: { token: "a".repeat(43), password: newPassword }, headers })
    ).status(),
  ).toBe(403);
});
