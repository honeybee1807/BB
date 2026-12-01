// Rules for the sign-in, two-step code, sign-out and forgot-password requests, checked on the server.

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

// Length is the only password rule; Supabase is set to the same 12-character minimum.
// Shared by setting up an account from an invite and choosing a new one after a reset.
export const newPassword = z
  .string()
  .min(12, { error: "Use at least 12 characters." })
  .max(200, { error: "Use 200 characters or fewer." });

// The one-time code from an invite or reset link: 43 characters, letters, numbers, - and _.
export const linkToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

// Asking for a reset link: the email is tidied to lower case before it is checked.
export const forgotPasswordSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Enter a valid email address." }).max(254)),
});
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;

// What the server receives from a reset link: its code and the new password.
export const resetPasswordSchema = z.strictObject({ token: linkToken, password: newPassword });

// What the reset form checks in the browser, including that both password boxes match.
export const resetFormSchema = z
  .strictObject({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], error: "The passwords don't match." });
export type ResetFormInput = z.input<typeof resetFormSchema>;
