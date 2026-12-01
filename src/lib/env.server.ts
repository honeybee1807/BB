import "server-only";
// Reads the private server settings (email, Turnstile, health check). Never sent to the browser.

// A blank setting counts as not set.
function optional(value: string | undefined): string | undefined {
  return value && value.trim() !== "" ? value.trim() : undefined;
}

// Turns "a@x.com, b@x.com" into a list of addresses.
function list(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

// The service role key is only read in src/lib/supabase/admin.ts.
export const serverEnv = {
  get resendApiKey(): string | undefined {
    return optional(process.env.RESEND_API_KEY);
  },
  get emailFrom(): string | undefined {
    return optional(process.env.EMAIL_FROM);
  },
  get inquiryNotifyTo(): string[] {
    return list(process.env.INQUIRY_NOTIFY_TO);
  },
  get securityAlertTo(): string[] {
    return list(process.env.SECURITY_ALERT_TO);
  },
  get turnstileSecretKey(): string | undefined {
    return optional(process.env.TURNSTILE_SECRET_KEY);
  },
  get healthToken(): string | undefined {
    return optional(process.env.HEALTH_TOKEN);
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === "production";
  },
};
