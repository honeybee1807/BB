// Rules for the sign-in, two-step code and sign-out requests, checked on the server.

import { z } from "zod";

// shared by the login form and the login route
export const loginSchema = z.strictObject({
  email: z.email({ error: "Enter a valid email address." }).max(254),
  password: z.string().min(1, { error: "Enter your password." }).max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

// Setting up the authenticator app takes no input; strictObject still refuses any extra fields.
export const mfaEnrolSchema = z.strictObject({});

// The 6-digit code from the authenticator app, plus which app (factor) it belongs to.
export const mfaVerifySchema = z.strictObject({
  factorId: z.uuid(),
  code: z.string().regex(/^\d{6}$/, { error: "Enter the 6-digit code from your authenticator app." }),
});

// Why the person was signed out: they clicked Sign out, or they were idle for an hour.
export const logoutSchema = z.strictObject({
  reason: z.enum(["user", "idle"]).optional(),
});
