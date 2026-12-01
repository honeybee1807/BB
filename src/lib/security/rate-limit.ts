import "server-only";
// Limits how often something can be tried (sign-ins, codes, inquiries, invites), counted in the database.
import { getAdminClient } from "@/lib/supabase/admin";

// 5 wrong passwords or codes in 15 minutes locks that email or address out for the rest of the window.
export const LOGIN_LIMIT = { max: 5, windowSeconds: 15 * 60 } as const;
export const MFA_LIMIT = { max: 5, windowSeconds: 15 * 60 } as const;

// Hourly first, so attempts refused by the hourly limit don't use up the daily allowance.
export const INQUIRY_LIMITS = [
  { bucket: "inquiry_ip_hour", max: 5, windowSeconds: 60 * 60 },
  { bucket: "inquiry_ip_day", max: 20, windowSeconds: 24 * 60 * 60 },
] as const;

// Sending and resending both count, per owner and per invited address.
export const INVITE_LIMITS = {
  owner: { bucket: "invite_owner", max: 10, windowSeconds: 60 * 60 },
  email: { bucket: "invite_email", max: 3, windowSeconds: 24 * 60 * 60 },
} as const;

// Attempts to accept an invite, per visitor address.
export const ACCEPT_LIMIT = { bucket: "invite_accept_ip", max: 10, windowSeconds: 15 * 60 } as const;

// Forgot password: requests per visitor address and per email, and attempts to use a reset link.
export const RESET_LIMITS = {
  ip: { bucket: "reset_request_ip", max: 5, windowSeconds: 15 * 60 },
  email: { bucket: "reset_request_email", max: 3, windowSeconds: 60 * 60 },
  use: { bucket: "reset_use_ip", max: 10, windowSeconds: 15 * 60 },
} as const;

type RateLimitBucket =
  | "login_fail_email"
  | "login_fail_ip"
  | "mfa_fail_user"
  | (typeof INQUIRY_LIMITS)[number]["bucket"]
  | (typeof INVITE_LIMITS)[keyof typeof INVITE_LIMITS]["bucket"]
  | typeof ACCEPT_LIMIT.bucket
  | (typeof RESET_LIMITS)[keyof typeof RESET_LIMITS]["bucket"];

// Counts and records in one locked step, so parallel requests can't slip past the limit.
export async function hit(bucket: RateLimitBucket, keyHash: string, windowSeconds: number, max: number) {
  const { data, error } = await getAdminClient().rpc("rate_limit_hit", {
    p_bucket: bucket,
    p_key_hash: keyHash,
    p_window_seconds: windowSeconds,
    p_max: max,
  });
  if (error) throw new Error("Rate limit check failed");
  return data === true;
}

// How many times something happened in the window, without recording a new attempt.
export async function countEvents(bucket: RateLimitBucket, keyHash: string, windowSeconds: number): Promise<number> {
  const { data, error } = await getAdminClient().rpc("rate_limit_count", {
    p_bucket: bucket,
    p_key_hash: keyHash,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error("Rate limit check failed");
  return data ?? 0;
}

// Records one attempt, for example a wrong password.
export async function recordEvent(bucket: RateLimitBucket, keyHash: string): Promise<void> {
  const { error } = await getAdminClient().rpc("rate_limit_record", { p_bucket: bucket, p_key_hash: keyHash });
  if (error) throw new Error("Rate limit record failed");
}

// Wipes the count, for example after a correct password.
export async function clearEvents(bucket: RateLimitBucket, keyHash: string): Promise<void> {
  const { error } = await getAdminClient().rpc("rate_limit_clear", { p_bucket: bucket, p_key_hash: keyHash });
  if (error) throw new Error("Rate limit clear failed");
}
