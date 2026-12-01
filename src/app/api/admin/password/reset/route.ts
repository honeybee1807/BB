// API: POST /api/admin/password/reset. Someone opening a password reset link chooses a new password here.

import { json, readJsonBody, responses } from "@/lib/http";
import { audit } from "@/lib/security/audit";
import { getClientIp } from "@/lib/security/client-info";
import { hashIdentifier } from "@/lib/security/hash";
import { hashInviteToken } from "@/lib/security/invite-token";
import { isSameOrigin } from "@/lib/security/origin";
import { RESET_LIMITS, hit } from "@/lib/security/rate-limit";
import { getAdminClient } from "@/lib/supabase/admin";
import { resetPasswordSchema } from "@/lib/validation/auth";

// One message for every unusable link, so the reply says nothing about the account.
const UNUSABLE = () =>
  json(
    {
      ok: false,
      error:
        "This reset link can't be used. It may have expired or been used already. Ask for a new one from the sign-in page.",
    },
    400,
  );

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return responses.forbiddenOrigin();

  // At most 10 attempts per 15 minutes from one address, so codes can't be guessed.
  const ipHash = hashIdentifier("ip", getClientIp(request.headers));
  const { use } = RESET_LIMITS;
  try {
    if (!(await hit(use.bucket, ipHash, use.windowSeconds, use.max))) {
      return json({ ok: false, error: "Too many attempts. Please wait 15 minutes and try again." }, 429);
    }
  } catch {
    return responses.serverError();
  }

  const parsed = resetPasswordSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return responses.badRequest(parsed.error.issues[0]?.message);
  const { token, password } = parsed.data;
  const db = getAdminClient();

  // Use the link up in one step, so it can never work twice, even if sent twice at once.
  const { data: reset, error } = await db
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("token_hash", hashInviteToken(token))
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .select("id, user_id")
    .maybeSingle();
  if (error) return responses.serverError();
  if (!reset) return UNUSABLE();

  // Someone switched off since the link was sent can't get back in this way.
  const { data: profile, error: profileError } = await db
    .from("admin_profiles")
    .select("is_active")
    .eq("id", reset.user_id)
    .maybeSingle();
  if (profileError) return responses.serverError();
  if (!profile?.is_active) return UNUSABLE();

  // If Supabase refuses the password, the link is given back so they can choose another.
  const { error: updateError } = await db.auth.admin.updateUserById(reset.user_id, { password });
  if (updateError) {
    await db.from("password_resets").update({ used_at: null }).eq("id", reset.id);
    return json({ ok: false, error: "That password can't be used. Please choose a different one." }, 400);
  }

  await audit({
    actorId: reset.user_id,
    action: "password.reset",
    entityType: "admin",
    entityId: reset.user_id,
    ipHash,
  });
  return json({ ok: true });
}
