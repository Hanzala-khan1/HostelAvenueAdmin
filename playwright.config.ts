import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests against the real API (no mocks). Needs the API on API_URL and this app on WEB_URL
 * (`npm run build && npm start`), plus test accounts in env — see e2e/README.md.
 */
export default defineConfig({
  testDir: './e2e',
  // One shared local database: run serially so flows don't race each other.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: process.env.WEB_URL ?? 'http://localhost:3001',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'desktop',
      dependencies: ['setup'],
      testIgnore: /.*\.setup\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } },
    },
  ],
});
