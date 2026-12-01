// Deleting a home, and the Recycle bin that restores or erases homes and blog posts.
import { expect, test, type APIRequestContext } from "@playwright/test";
import { totpCode } from "../tests/api/totp";
import { admin, apiAs, auditRows, cleanup, createUser, password, run, type TestUser } from "./support";

test.describe.configure({ mode: "serial", timeout: 120_000 });

let owner: TestUser;
let team: TestUser;
let ownerApi: APIRequestContext;
let estateId = "";

async function signIn(email: string, enrol = false): Promise<APIRequestContext> {
  const api = await apiAs();
  expect((await api.post("/api/admin/login", { data: { email, password } })).status()).toBe(200);
  if (enrol) {
    const mfa = (await (await api.post("/api/admin/mfa/enroll", { data: {} })).json()) as {
      factorId: string;
      secret: string;
    };
    await api.post("/api/admin/mfa/verify", { data: { factorId: mfa.factorId, code: totpCode(mfa.secret) } });
  }
  return api;
}

async function addHome(slug: string) {
  const { data } = await admin
    .from("properties")
    .insert({ name: `Delete Test ${slug}`, slug, estate_id: estateId, is_published: true })
    .select("id")
    .single();
  return data!.id;
}

const deletedAt = async (id: string) =>
  (await admin.from("properties").select("deleted_at").eq("id", id).single()).data?.deleted_at;

test.beforeAll(async () => {
  owner = await createUser("delete-owner", { role: "owner", fullName: "Delete Owner" });
  team = await createUser("delete-team", { role: "team_member", fullName: "Delete Team" });
  ownerApi = await signIn(owner.email, true);
  estateId = (await admin.from("estates").select("id").limit(1).single()).data!.id;
});

test.afterAll(async () => {
  await admin.from("properties").delete().like("slug", `e2e-delete-${run}%`);
  await cleanup();
});

test("a team member cannot delete a home", async () => {
  const id = await addHome(`e2e-delete-${run}-team`);
  const api = await signIn(team.email);
  expect((await api.delete(`/api/admin/properties/${id}`)).status()).toBe(404);
  expect(await deletedAt(id)).toBeNull();
  const page = await api.get(`/admin/properties/${id}`);
  expect(await page.text()).not.toContain("Delete this home");
});

test("the owner deletes a home and it leaves the website", async () => {
  const slug = `e2e-delete-${run}-api`;
  const id = await addHome(slug);
  const res = await ownerApi.delete(`/api/admin/properties/${id}`);
  expect(res.status(), await res.text()).toBe(200);
  expect(await deletedAt(id)).not.toBeNull();
  expect(await auditRows({ actorId: owner.id, action: "property.delete" })).toBeGreaterThan(0);
  expect((await (await apiAs()).get(`/properties/${slug}`)).status()).toBe(404);
  expect((await ownerApi.delete(`/api/admin/properties/${id}`)).status()).toBe(404);
});

test("the owner confirms in a dialog before the home is deleted", async ({ browser }) => {
  const id = await addHome(`e2e-delete-${run}-ui`);
  const context = await browser.newContext({ storageState: await ownerApi.storageState() });
  const page = await context.newPage();
  await page.goto(`/admin/properties/${id}`);
  await page.getByRole("button", { name: "Delete home" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: /^Delete Delete Test/ })).toBeVisible();
  await dialog.getByRole("button", { name: "Keep it" }).click();
  await expect(dialog).toBeHidden();
  expect(await deletedAt(id)).toBeNull();

  await page.getByRole("button", { name: "Delete home" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Yes, delete it" }).click();
  await page.waitForURL(/\/admin\/properties$/);
  expect(await deletedAt(id)).not.toBeNull();
  await context.close();
});

test("a team member cannot open the recycle bin or use it", async () => {
  const id = await addHome(`e2e-delete-${run}-binteam`);
  await admin.from("properties").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  const api = await signIn(team.email);
  expect((await api.get("/admin/bin")).status()).toBe(404);
  expect((await api.patch(`/api/admin/bin/home/${id}`)).status()).toBe(404);
  expect((await api.delete(`/api/admin/bin/home/${id}`)).status()).toBe(404);
  expect(await deletedAt(id)).not.toBeNull();
});

test("the owner restores a deleted home and it is back on the website", async () => {
  const slug = `e2e-delete-${run}-restore`;
  const id = await addHome(slug);
  expect((await ownerApi.delete(`/api/admin/properties/${id}`)).status()).toBe(200);
  expect(await (await ownerApi.get("/admin/bin")).text()).toContain(`Delete Test ${slug}`);

  const res = await ownerApi.patch(`/api/admin/bin/home/${id}`);
  expect(res.status(), await res.text()).toBe(200);
  expect(await deletedAt(id)).toBeNull();
  expect(await auditRows({ actorId: owner.id, action: "property.restore" })).toBeGreaterThan(0);
  expect((await (await apiAs()).get(`/properties/${slug}`)).status()).toBe(200);
  // a home that is not in the bin cannot be restored or permanently deleted
  expect((await ownerApi.patch(`/api/admin/bin/home/${id}`)).status()).toBe(404);
  expect((await ownerApi.delete(`/api/admin/bin/home/${id}`)).status()).toBe(404);
  expect(await deletedAt(id)).toBeNull();
});

test("the owner permanently deletes a home from the bin", async () => {
  const id = await addHome(`e2e-delete-${run}-purge`);
  expect((await ownerApi.delete(`/api/admin/properties/${id}`)).status()).toBe(200);
  const res = await ownerApi.delete(`/api/admin/bin/home/${id}`);
  expect(res.status(), await res.text()).toBe(200);
  const { data } = await admin.from("properties").select("id").eq("id", id);
  expect(data).toEqual([]);
  expect(await auditRows({ actorId: owner.id, action: "property.purge" })).toBeGreaterThan(0);
});

test("the owner restores a blog post and permanently deletes another", async () => {
  const posts = await Promise.all(
    ["restore", "purge"].map(async (what) => {
      const { data } = await admin
        .from("blog_posts")
        .insert({
          title: `Bin Post ${what}`,
          slug: `e2e-delete-${run}-post-${what}`,
          deleted_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      return data!.id;
    }),
  );
  try {
    expect((await ownerApi.patch(`/api/admin/bin/post/${posts[0]}`)).status()).toBe(200);
    expect((await ownerApi.delete(`/api/admin/bin/post/${posts[1]}`)).status()).toBe(200);
    const { data } = await admin.from("blog_posts").select("id, deleted_at").in("id", posts);
    expect(data).toEqual([{ id: posts[0], deleted_at: null }]);
    // an unknown kind of item is not found
    expect((await ownerApi.patch(`/api/admin/bin/region/${posts[0]}`)).status()).toBe(404);
  } finally {
    await admin.from("blog_posts").delete().in("id", posts);
  }
});
