// API: /api/admin/bin/[kind]/[id]. The owner restores a deleted home or blog post, or permanently deletes it.

import { after } from "next/server";
import { z } from "zod";
import { adminRequest, dbError, notFound, refresh, type AdminRequest } from "@/lib/admin-route";
import { sendSecurityAlert } from "@/lib/email/send";
import { deleteAlertEmail } from "@/lib/email/templates";
import { json, responses } from "@/lib/http";
import { removeImages } from "@/lib/images";
import { audit } from "@/lib/security/audit";
import { getAdminClient } from "@/lib/supabase/admin";

// The two kinds of item the bin holds. Team members are restored and removed through the team routes.
const kindSchema = z.enum(["home", "post"]);
type Kind = z.infer<typeof kindSchema>;

const LABEL: Record<Kind, string> = { home: "Home", post: "Blog post" };

// Checks the address and the session. Returns the item kind, or the reply to send instead.
async function binRequest(request: Request, ctx: RouteContext<"/api/admin/bin/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const parsed = kindSchema.safeParse(kind);
  if (!parsed.success || !z.uuid().safeParse(id).success) return notFound("item");
  const req = await adminRequest(request, z.undefined(), { ownerOnly: true });
  if (req instanceof Response) return req;
  return { req, kind: parsed.data, id };
}

// Finds a deleted item through the owner's session, with the stored files that go with it.
// Only the owner can see deleted rows, so this is also the permission check for the purge.
async function findDeleted(req: AdminRequest<unknown>, kind: Kind, id: string) {
  if (kind === "home") {
    const { data, error } = await req.supabase
      .from("properties")
      .select("name")
      .eq("id", id)
      .not("deleted_at", "is", null)
      .maybeSingle();
    if (error) throw new Error("Bin lookup failed");
    if (!data) return null;
    const { data: photos, error: photoError } = await getAdminClient()
      .from("property_photos")
      .select("storage_path, thumb_path")
      .eq("property_id", id);
    if (photoError) throw new Error("Bin lookup failed");
    return { name: data.name, files: photos.flatMap((p) => [p.storage_path, p.thumb_path]) };
  }
  const { data, error } = await req.supabase
    .from("blog_posts")
    .select("title, featured_image_path")
    .eq("id", id)
    .not("deleted_at", "is", null)
    .maybeSingle();
  if (error) throw new Error("Bin lookup failed");
  if (!data) return null;
  return { name: data.title, files: data.featured_image_path ? [data.featured_image_path] : [] };
}

// Restore: clear deleted_at so the item comes back exactly as it was, published or not.
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/bin/[kind]/[id]">) {
  const checked = await binRequest(request, ctx);
  if (checked instanceof Response) return checked;
  const { req, kind, id } = checked;

  // The database only lets the owner change deleted_at.
  const restore = { deleted_at: null };
  const { data, error } =
    kind === "home"
      ? await req.supabase
          .from("properties")
          .update(restore)
          .eq("id", id)
          .not("deleted_at", "is", null)
          .select("id")
          .maybeSingle()
      : await req.supabase
          .from("blog_posts")
          .update(restore)
          .eq("id", id)
          .not("deleted_at", "is", null)
          .select("id")
          .maybeSingle();
  if (error) return dbError(error);
  if (!data) return notFound("item");

  await audit({
    actorId: req.identity.userId,
    action: kind === "home" ? "property.restore" : "post.restore",
    entityType: kind === "home" ? "property" : "post",
    entityId: id,
    ipHash: req.ipHash,
  });
  refresh(kind === "home" ? "listings" : "blog");
  return json({ ok: true });
}

// Permanently delete: only an item already in the bin, then its stored photos, then an alert email.
export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/bin/[kind]/[id]">) {
  const checked = await binRequest(request, ctx);
  if (checked instanceof Response) return checked;
  const { req, kind, id } = checked;

  let item;
  try {
    item = await findDeleted(req, kind, id);
  } catch {
    return responses.serverError();
  }
  if (!item) return notFound("item");

  // Signed-in admins have no delete rights on these tables, so the owner-only purge uses the service role.
  // A home's photos and dates go with it; its inquiries and testimonials stay, without the home.
  const db = getAdminClient();
  const { error } =
    kind === "home"
      ? await db.from("properties").delete().eq("id", id).not("deleted_at", "is", null)
      : await db.from("blog_posts").delete().eq("id", id).not("deleted_at", "is", null);
  if (error) return dbError(error);
  await removeImages(kind === "home" ? "property-photos" : "blog-images", item.files);

  await audit({
    actorId: req.identity.userId,
    action: kind === "home" ? "property.purge" : "post.purge",
    entityType: kind === "home" ? "property" : "post",
    entityId: id,
    ipHash: req.ipHash,
  });
  // Email the alert after the reply has gone, so a slow email never holds up the page.
  const actorName = req.identity.fullName;
  after(() =>
    sendSecurityAlert(
      `${kind} purge`,
      deleteAlertEmail({
        actorName,
        action: "permanently purged",
        entityLabel: `${LABEL[kind]} "${item.name}"`,
        when: new Date(),
        restoreHint: "It was in the Recycle bin and has now been erased. Only a database backup can bring it back.",
      }),
    ),
  );
  return json({ ok: true });
}
