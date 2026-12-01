// Creates the one-time code inside a team invite or password reset link, and the hash of it that the database stores.

import { createHash, randomBytes } from "node:crypto";

// 256 random bits, so an unkeyed hash is enough: the token can't be worked back from it.
export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// The token goes in the email; only its hash is saved, so a database leak can't be used to accept invites.
export function newInviteToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashInviteToken(token) };
}
