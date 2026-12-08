import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "line",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:3000",
  },
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL:
        "postgresql://shop:shoppass@127.0.0.1:5433/shop_test?schema=public",
      BETTER_AUTH_URL: "http://127.0.0.1:3000",
      BETTER_AUTH_SECRET:
        "playwright-test-secret-that-is-at-least-32-characters",
      GITHUB_CLIENT_ID: "playwright-test-client",
      GITHUB_CLIENT_SECRET: "playwright-test-secret",
    },
  },
});
