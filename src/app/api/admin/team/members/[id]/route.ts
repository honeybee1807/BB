// API: /api/admin/team/members/[id]. The owner changes someone's role, removes them to the Recycle bin
// or brings them back (access off or on), or permanently deletes their login from the bin (their name stays).

import { z } from "zod";
import { adminRequest, notFound, type AdminRequest } from "@/lib/admin-route";
import { json, responses } from "@/lib/http";
import { audit } from "@/lib/security/audit";
import { getAdminClient } from "@/lib/supabase/admin";
import { memberUpdateSchema } from "@/lib/validation/team";

const NOT_YOURSELF = () => json({ ok: false, error: "You can't change your own role or access." }, 400);
const LAST_OWNER = () => json({ ok: false, error: "There must always be at least one active owner." }, 409);

// Long enough to mean "until switched back on"; Supabase has no permanent ban.
const BANNED = "876000h";

// Finds one person in the owner's team list, or undefined.
async function findMember(req: AdminRequest<unknown>, id: string) {
  const { data, error } = await req.supabase.rpc("list_team");
  if (error) throw new Error("Team lookup failed");
  return data.find((m) => m.id === id);
}

// Change a member's role, or switch their access off or back on.
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/team/members/[id]">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return notFound("team member");
  const req = await adminRequest(request, memberUpdateSchema, { ownerOnly: true });
  if (req instanceof Response) return req;
  if (id === req.identity.userId) return NOT_YOURSELF();

  let member;
  try {
    member = await findMember(req, id);
  } catch {
    return responses.serverError();
  }
  if (!member) return notFound("team member");

  // Save the change. The database also refuses to leave the site with no active owner.
  const change = "role" in req.data ? { role: req.data.role } : { is_active: req.data.active };
  const { data: saved, error } = await req.supabase
    .from("admin_profiles")
    .update(change)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error?.code === "23514") return LAST_OWNER();
  if (error?.code === "42501") return NOT_YOURSELF();
  if (error) return responses.serverError();
  if (!saved) return notFound("team member");

  const base = { actorId: req.identity.userId, entityType: "admin", entityId: id, ipHash: req.ipHash };
  if ("role" in req.data) {
    await audit({ ...base, action: "team.role", metadata: { from: member.role, to: req.data.role } });
    return json({ ok: true });
  }

  // The profile change already stops access; the ban also ends any open session at its next refresh.
  const { error: banError } = await getAdminClient().auth.admin.updateUserById(id, {
    ban_duration: req.data.active ? "none" : BANNED,
  });
  await audit({ ...base, action: req.data.active ? "team.reactivate" : "team.deactivate" });
  if (banError) {
    return json({ ok: false, error: "Their access changed, but their sign-in didn't update. Please try again." }, 502);
  }
  return json({ ok: true });
}

// Permanently delete, only for someone already in the Recycle bin (access switched off), so one
// mis-click on the Team page can always be undone. Only their login goes (email, password,
// authenticator); their staff record and name stay on the inquiries, posts and audit entries
// from their time on the team, because those are business records.
export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/team/members/[id]">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return notFound("team member");
  const req = await adminRequest(request, z.undefined(), { ownerOnly: true });
  if (req instanceof Response) return req;
  if (id === req.identity.userId) return json({ ok: false, error: "You can't remove yourself." }, 400);

  let member;
  try {
    member = await findMember(req, id);
  } catch {
    return responses.serverError();
  }
  if (!member) return notFound("team member");
  if (member.is_active) {
    return json(
      {
        ok: false,
        error: "Remove them from the team first. You can then permanently delete them from the Recycle bin.",
      },
      409,
    );
  }
  // Mark the record first, so it can never be switched back on, then delete the login. If the
  // login delete fails, they are still switched off and blocked, and it can be tried again.
  // Switching them off already refused to leave no active owner.
  const db = getAdminClient();
  const { error: markError } = await db
    .from("admin_profiles")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("is_active", false);
  if (markError) return responses.serverError();
  const { error } = await db.auth.admin.deleteUser(id);
  if (error) return responses.serverError();
  await audit({
    actorId: req.identity.userId,
    action: "team.remove",
    entityType: "admin",
    entityId: id,
    ipHash: req.ipHash,
  });
  return json({ ok: true });
}
