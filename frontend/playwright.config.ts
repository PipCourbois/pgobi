/**
 * Playwright config for end-to-end tests.
 *
 * Runs the real backend (FastAPI on :8000) and the real frontend (Vite on :5173),
 * then drives the app in Chromium. Existing servers on those ports are reused.
 *
 * Run: npm run e2e
 */

import { defineConfig, devices } from '@playwright/test'

const FRONTEND_URL = 'http://localhost:5173'
const BACKEND_URL = 'http://localhost:8000'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // the tests share one backend, so run them one at a time
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: FRONTEND_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'venv/Scripts/python -m uvicorn main:app --port 8000',
      cwd: '../backend',
      url: `${BACKEND_URL}/docs`,
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      url: FRONTEND_URL,
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
})
