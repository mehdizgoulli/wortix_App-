import { defineConfig, devices } from '@playwright/test';

// Not 3000, so the tests also run while `pnpm dev` is open.
const PORT = 3100;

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
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm exec next start --hostname 127.0.0.1 --port ${String(PORT)}`,
    port: PORT,
    reuseExistingServer: false,
  },
});
