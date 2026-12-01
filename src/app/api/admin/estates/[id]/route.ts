// API: /api/admin/estates/[id]. Edits or deletes one estate (owner only).

import { z } from "zod";
import { adminRequest, dbError, notFound, refresh } from "@/lib/admin-route";
import { json } from "@/lib/http";
import { audit } from "@/lib/security/audit";
import { estateSchema } from "@/lib/validation/admin";

// Save changes to an estate.
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/estates/[id]">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return notFound("estate");
  const req = await adminRequest(request, estateSchema, { ownerOnly: true });
  if (req instanceof Response) return req;
  const { data: saved, error } = await req.supabase
    .from("estates")
    .update(req.data)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return dbError(error);
  if (!saved) return notFound("estate");
  await audit({
    actorId: req.identity.userId,
    action: "estate.update",
    entityType: "estate",
    entityId: id,
    ipHash: req.ipHash,
  });
  refresh("listings");
  return json({ ok: true });
}

// Delete an estate. The database refuses while homes still belong to it.
export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/estates/[id]">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return notFound("estate");
  const req = await adminRequest(request, z.undefined(), { ownerOnly: true });
  if (req instanceof Response) return req;
  const { data: gone, error } = await req.supabase.from("estates").delete().eq("id", id).select("id").maybeSingle();
  if (error?.code === "23503") return json({ ok: false, error: "Move or delete its homes first." }, 409);
  if (error) return dbError(error);
  if (!gone) return notFound("estate");
  await audit({
    actorId: req.identity.userId,
    action: "estate.delete",
    entityType: "estate",
    entityId: id,
    ipHash: req.ipHash,
  });
  refresh("listings");
  return json({ ok: true });
}
