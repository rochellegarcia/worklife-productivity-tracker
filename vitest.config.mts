import { defineConfig } from "vitest/config";

// Unit tests for the pure logic in lib/core/ (plan §7, §11).
// Tests run in plain Node: no browser, no database, no network.
export default defineConfig({
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts"],
  },
});
