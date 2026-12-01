// Rules for the Team page: inviting people, changing roles, switching access off and accepting an invite.

import { z } from "zod";
import { linkToken, newPassword as password } from "./auth";

const role = z.enum(["owner", "team_member"], { error: "Choose a role." });

// Sending an invite: the email is tidied to lower case before it is checked.
export const inviteSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Enter a valid email address." }).max(254)),
  role,
});

// Resending or cancelling an invite that hasn't been accepted yet.
export const inviteActionSchema = z.strictObject({ action: z.enum(["resend", "cancel"]) });

// Changing a member: either their role or whether their access is on, one at a time.
export const memberUpdateSchema = z.union([z.strictObject({ role }), z.strictObject({ active: z.boolean() })]);

const fullName = z.string().trim().min(1, { error: "Enter your name." }).max(100);
// What the server receives when someone accepts an invite. The token is the 43-character code from the link.
export const acceptInviteSchema = z.strictObject({
  token: linkToken,
  fullName,
  password,
});

// What the invite form checks in the browser, including that both password boxes match.
export const acceptFormSchema = z
  .strictObject({ fullName, password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], error: "The passwords don't match." });
export type AcceptFormInput = z.input<typeof acceptFormSchema>;
