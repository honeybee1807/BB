// Unit tests for keeping the service role key inside src/lib/supabase/admin.ts. Run with npm run test.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const KEY_NAME = ["SERVICE", "ROLE"].join("_");

function filesMentioning(pattern: string, ...paths: string[]): string[] {
  try {
    const out = execFileSync("git", ["grep", "-l", "-F", pattern, "--", ...paths], { encoding: "utf8" });
    return out.trim().split("\n").filter(Boolean).sort();
  } catch (error) {
    // git grep exits with 1 when nothing matches
    if ((error as { status?: number }).status === 1) return [];
    throw error;
  }
}

describe("service role key", () => {
  it("is read only in src/lib/supabase/admin.ts", () => {
    expect(filesMentioning(KEY_NAME, "src", ":!src/lib/supabase/admin-key.test.ts")).toEqual([
      "src/lib/supabase/admin.ts",
    ]);
  });

  it("is named only in the files that are allowed to name it", () => {
    // A new file on this list needs a review: the key must never reach the browser.
    expect(filesMentioning(KEY_NAME, ".", ":!src/lib/supabase/admin-key.test.ts")).toEqual([
      ".env.example",
      ".github/workflows/test.yml",
      "README.md",
      "eslint.config.mjs",
      "playwright.config.ts",
      "scripts/check-bundle.ts",
      "src/lib/supabase/admin.ts",
      "tests/api/local-stack.ts",
    ]);
  });

  it("lives in a module that starts with import server-only", () => {
    const first = readFileSync("src/lib/supabase/admin.ts", "utf8").split("\n")[0];
    expect(first).toBe('import "server-only";');
  });

  it("is never imported by a client component", () => {
    const importers = filesMentioning("supabase/admin", "src", ":!src/lib/supabase/admin-key.test.ts");
    const client = importers.filter((file) => /^\s*["']use client["']/.test(readFileSync(file, "utf8")));
    expect(client).toEqual([]);
  });
});
