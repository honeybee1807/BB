// Unit test for the proxy's owner-only list: it must name every admin page that is marked owner-only. Run with npm run test.

import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { OWNER_ONLY_PAGES } from "./proxy";

const ADMIN = join(process.cwd(), "src", "app", "admin");

// Every page.tsx under src/app/admin, as the address it serves (route groups such as (panel) removed).
function adminPages(dir = ADMIN): { address: string; source: string }[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return adminPages(path);
    if (entry.name !== "page.tsx") return [];
    const parts = relative(ADMIN, dir)
      .split(sep)
      .filter((p) => p && !p.startsWith("("));
    return [{ address: ["/admin", ...parts].join("/"), source: readFileSync(path, "utf8") }];
  });
}

describe("OWNER_ONLY_PAGES", () => {
  it("names every admin page marked owner-only, and nothing else", () => {
    const marked = adminPages()
      .filter((p) => p.source.includes("ownerOnly: true"))
      .map((p) => p.address)
      .sort();
    expect(marked).toEqual([...OWNER_ONLY_PAGES].sort());
  });
});
