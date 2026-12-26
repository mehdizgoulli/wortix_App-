import { defineConfig, devices } from '@playwright/test';

// Not 3000, so the tests also run while `pnpm dev` is open.
const PORT = 3100;
const API_PORT = 4100;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // A flaky test is a bug, so there are no retries that could hide it.
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    locale: 'de-DE',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: 'api-proxy.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    // Runs last, because it blocks the login for this computer.
    { name: 'login-limit', testMatch: 'api-proxy.spec.ts', dependencies: ['chromium'] },
  ],
  webServer: [
    {
      // The built API with its own temporary database.
      command: 'node ../api/test/e2e-server.ts',
      env: { API_PORT: String(API_PORT), APP_ORIGIN: `http://localhost:${String(PORT)}` },
      url: `http://127.0.0.1:${String(API_PORT)}/health/ready`,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
    {
      command: `pnpm exec next start --hostname 127.0.0.1 --port ${String(PORT)}`,
      env: { API_ORIGIN: `http://127.0.0.1:${String(API_PORT)}` },
      port: PORT,
      reuseExistingServer: false,
    },
  ],
});
