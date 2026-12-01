// npm run db:test and db:test:setup: database tests, and setting up the test project. Never touches live.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

// setup: apply every migration and the seed to the test project. test: run the pgTAP tests there.
const mode = process.argv[2];
if (mode !== "setup" && mode !== "test") {
  process.stderr.write("Usage: node scripts/test-db.ts setup|test\n");
  process.exit(2);
}

function env(file: string): Record<string, string | undefined> {
  return existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};
}

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

// Without .env.test (GitHub's runners) the pgTAP tests run on the throwaway local stack.
if (!existsSync(".env.test")) {
  if (mode === "setup") fail("No .env.test, so there is no test project to set up.");
  process.exit(spawnSync("npx", ["supabase", "test", "db"], { stdio: "inherit" }).status ?? 1);
}

const test = env(".env.test");
const dbUrl = test.TEST_DB_URL;
const apiUrl = test.NEXT_PUBLIC_SUPABASE_URL;
if (!dbUrl || !apiUrl) fail("Fill in TEST_DB_URL and NEXT_PUBLIC_SUPABASE_URL in .env.test.");

const projectRef = (url: string) => new URL(url).hostname.split(".")[0];
const testRef = projectRef(apiUrl);
const liveUrl = env(".env.local").NEXT_PUBLIC_SUPABASE_URL;
if (!liveUrl) fail("Could not read the live project from .env.local, so the test project cannot be checked.");
const liveRef = projectRef(liveUrl);

// The pooler string names the project in its user (postgres.<ref>); a direct string in its host (db.<ref>).
const db = new URL(dbUrl);
const dbRef = db.username.split(".")[1] ?? db.hostname.split(".")[1];
if (dbRef !== testRef) fail("TEST_DB_URL does not point at the test project in .env.test.");
if (dbRef === liveRef || testRef === liveRef) fail("Refusing: that is the live project.");

const args =
  mode === "setup"
    ? ["supabase", "db", "push", `--remote=${dbUrl}`, "--include-seed", "--yes"]
    : ["supabase", "test", "db", `--remote=${dbUrl}`];
const result = spawnSync("npx", args, { stdio: "inherit" });
process.exit(result.status ?? 1);
