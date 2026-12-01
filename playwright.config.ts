// Settings for the browser tests (npm run test:e2e): Chrome on desktop and a phone, and the test server.

import { defineConfig, devices } from "@playwright/test";
import { BASE_URL as baseURL, stack } from "./e2e/support";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: "list",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] }, testMatch: /.*\.ui\.spec\.ts/ },
  ],
  // Its own server on the test project, so tests never write to the live project that .env.local names.
  webServer: {
    command: "npx next dev --port 3100",
    url: `${baseURL}/admin/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      NEXT_PUBLIC_SUPABASE_URL: stack.url,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: stack.anonKey,
      SUPABASE_SERVICE_ROLE_KEY: stack.serviceKey,
      NEXT_PUBLIC_SITE_URL: baseURL,
      RESEND_API_KEY: "",
    },
  },
});
