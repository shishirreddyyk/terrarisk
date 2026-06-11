import { defineConfig, devices } from '@playwright/test';

// End-to-end test configuration for TerraRisk.
//
// By default the suite boots the app itself (npm run dev) before running and
// tears it down after, so `npm run test:e2e` is fully self-contained - clone,
// install, test. To run against a deployed environment instead, set BASE_URL,
// e.g. BASE_URL=https://terrarisk.vercel.app npm run test:e2e.
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  // Skip the managed server when pointing at a deployed URL.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
