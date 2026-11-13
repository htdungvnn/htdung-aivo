import { defineConfig, devices } from "@playwright/test";

/**
 * The port the preview server listens on.
 *
 * `vite preview` serves the production build, so the end-to-end tests run
 * against the same output that Cloudflare serves.
 */
const PORT = Number(process.env["PLAYWRIGHT_PORT"] ?? 4173);
const baseURL =
  process.env["PLAYWRIGHT_BASE_URL"] ?? `http://127.0.0.1:${PORT}`;

/**
 * End-to-end tests for the AIVO web app.
 *
 * The suite covers the critical unauthenticated flows: the login screen, the
 * email validation and the one-time-code screen. The authenticated journey
 * depends on a running API and is therefore out of scope here.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 1 : 0,
  workers: process.env["CI"] ? 1 : undefined,
  reporter: process.env["CI"] ? [["github"], ["list"]] : [["list"]],
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `pnpm exec vite preview --port ${PORT} --host 127.0.0.1`,
    url: baseURL,
    reuseExistingServer: !process.env["CI"],
    timeout: 120_000,
  },
});
