// API: POST /api/admin/password/forgot. Emails a one-time password reset link to an active admin.

import { after } from "next/server";
import { sendPasswordReset } from "@/lib/email/send";
import { passwordResetEmail } from "@/lib/email/templates";
import { publicEnv } from "@/lib/env";
import { json, readJsonBody, responses } from "@/lib/http";
import { audit } from "@/lib/security/audit";
import { getClientIp } from "@/lib/security/client-info";
import { hashIdentifier } from "@/lib/security/hash";
import { newInviteToken } from "@/lib/security/invite-token";
import { isSameOrigin } from "@/lib/security/origin";
import { RESET_LIMITS, hit } from "@/lib/security/rate-limit";
import { getAdminClient } from "@/lib/supabase/admin";
import { forgotPasswordSchema } from "@/lib/validation/auth";

// The same reply whether or not the email is on the team, so the page never says who has an account.
const SENT = () => json({ ok: true });

// Looks the email up and, for an active admin only, saves a new link and emails it.
async function sendResetLink(email: string, ipHash: string): Promise<void> {
  const db = getAdminClient();
  const { data: userId, error } = await db.rpc("find_admin_for_reset", { p_email: email });
  if (error || !userId) return;

  // Any earlier link that wasn't used stops working when a new one is sent.
  const { error: clearError } = await db.from("password_resets").delete().eq("user_id", userId).is("used_at", null);
  if (clearError) return;
  // Only the hash is saved; the code itself goes in the email and nowhere else. The database sets the expiry.
  const { token, hash } = newInviteToken();
  const { data: saved, error: saveError } = await db
    .from("password_resets")
    .insert({ user_id: userId, token_hash: hash })
    .select("expires_at")
    .single();
  if (saveError) return;

  await audit({ actorId: userId, action: "password.reset_request", entityType: "admin", entityId: userId, ipHash });
  // The code sits after the # so it never reaches server or proxy logs.
  await sendPasswordReset(
    email,
    passwordResetEmail({
      link: `${publicEnv.siteUrl}/admin/reset-password#${token}`,
      expires: new Date(saved.expires_at),
    }),
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return responses.forbiddenOrigin();
  const parsed = forgotPasswordSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return responses.badRequest(parsed.error.issues[0]?.message);
  const { email } = parsed.data;

  // At most 5 requests per 15 minutes from one address, and 3 links an hour to one email.
  const ipHash = hashIdentifier("ip", getClientIp(request.headers));
  const { ip, email: perEmail } = RESET_LIMITS;
  try {
    if (!(await hit(ip.bucket, ipHash, ip.windowSeconds, ip.max))) {
      return json({ ok: false, error: "Too many requests. Please wait 15 minutes and try again." }, 429);
    }
    // Past the per-email limit the reply stays the same, but nothing more is sent.
    if (!(await hit(perEmail.bucket, hashIdentifier("email", email), perEmail.windowSeconds, perEmail.max))) {
      return SENT();
    }
  } catch {
    return responses.serverError();
  }

  // The lookup and email happen after the reply, so its timing doesn't show whether the email exists.
  after(() => sendResetLink(email, ipHash));
  return SENT();
}
