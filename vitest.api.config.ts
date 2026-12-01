// Settings for the API tests: npm run test:api.

import { defineConfig } from "vitest/config";

// runs against the test project in .env.test
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/api/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});
