// Reads the public settings (site address, Supabase address and keys) and stops with a clear error if one is missing.

// NEXT_PUBLIC_ values are inlined at build time, so each is read with a literal process.env.NAME.
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const publicEnv = {
  get supabaseUrl(): string {
    return required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
  },
  get supabaseAnonKey(): string {
    return required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  },
  get siteUrl(): string {
    return required("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL).replace(/\/+$/, "");
  },
  get turnstileSiteKey(): string {
    return required("NEXT_PUBLIC_TURNSTILE_SITE_KEY", process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  },
  // Switch for showing availability calendars to visitors; off unless set to "true".
  get showPublicAvailability(): boolean {
    return process.env.NEXT_PUBLIC_SHOW_PUBLIC_AVAILABILITY === "true";
  },
};
