// npm run check:bundle: makes sure the secret database key never ends up in files sent to browsers.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

// After npm run build: the files sent to browsers must not hold the service role key or its name.
const dir = path.join(process.env.NEXT_DIST_DIR || ".next", "static");
if (!existsSync(dir)) {
  process.stderr.write(`No ${dir}. Run npm run build first.\n`);
  process.exit(1);
}

const local = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {};
const key = local.SUPABASE_SERVICE_ROLE_KEY;
const needles = ["SUPABASE_SERVICE_ROLE_KEY", "sb_secret_", ...(key ? [key] : [])];

function files(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const full = path.join(folder, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });
}

const found = files(dir).filter((file) => {
  const text = readFileSync(file, "utf8");
  return needles.some((needle) => text.includes(needle));
});

if (found.length) {
  // Names only: printing the match would print the key.
  process.stderr.write(`Service role key or secret found in browser files:\n${found.join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(
  `Checked ${files(dir).length} browser files: no service role key${key ? "" : " (no key set, checked names only)"}.\n`,
);
