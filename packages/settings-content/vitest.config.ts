import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // The catalog is still being filled, so the suite may be empty for now.
    passWithNoTests: true,
  },
});
