import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/**
 * E2E and accessibility tests against the production build.
 * Browsers live inside node_modules (PLAYWRIGHT_BROWSERS_PATH=0, set by the `e2e` scripts).
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "es-ES",
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chromium-headless-shell" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chromium-headless-shell" } },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
});
