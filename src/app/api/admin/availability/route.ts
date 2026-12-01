// API: POST /api/admin/availability. Called when an admin blocks or opens dates on a calendar.

import { adminRequest } from "@/lib/admin-route";
import { json, responses } from "@/lib/http";
import { audit } from "@/lib/security/audit";
import { availabilitySchema } from "@/lib/validation/admin";

// Blocks or opens one date or a range. block_dates and open_dates run as the user, so RLS applies.
export async function POST(request: Request) {
  const req = await adminRequest(request, availabilitySchema);
  if (req instanceof Response) return req;
  const { propertyId, from, to, action } = req.data;
  const { supabase, identity } = req;

  // The home must exist and not be deleted.
  const { data: property, error: readError } = await supabase
    .from("properties")
    .select("id")
    .eq("id", propertyId)
    .is("deleted_at", null)
    .maybeSingle();
  if (readError) return responses.serverError();
  if (!property) return json({ ok: false, error: "That home could not be found." }, 404);

  // The database adds or removes one row per blocked night and returns how many changed.
  const fn = action === "block" ? "block_dates" : "open_dates";
  const { data: changed, error } = await supabase.rpc(fn, { p_property_id: propertyId, p_from: from, p_to: to });
  if (error) return responses.serverError();

  await audit({
    actorId: identity.userId,
    action: action === "block" ? "availability.block" : "availability.open",
    entityType: "property",
    entityId: propertyId,
    metadata: { from, to, changed: changed ?? 0 },
    ipHash: req.ipHash,
  });

  return json({ ok: true, changed: changed ?? 0 });
}
