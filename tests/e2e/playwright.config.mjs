import { defineConfig, devices } from '@playwright/test';

const BASE = (process.env.BASE_PATH || '/judges-outside-record/').replace(/\/?$/, '/');
const PORT = Number(process.env.PORT || 4173);

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  timeout: 60000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}${BASE}` },
  webServer: { command: `node scripts/serve.mjs`, cwd: new URL('../../', import.meta.url).pathname, env: { BASE_PATH: BASE, PORT: String(PORT) }, url: `http://localhost:${PORT}${BASE}`, reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: { width: 390, height: 844 } } },
  ],
});
