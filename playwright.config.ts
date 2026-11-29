import { defineConfig, devices } from '@playwright/test';
import { readFileSync } from 'node:fs';

const site = JSON.parse(readFileSync(new URL('./site.config.json', import.meta.url), 'utf8')) as { base: string };

const SITE_URL = `http://127.0.0.1:4321${site.base}`;

/**
 * Browser tests for the public site, run against the production build served
 * the way GitHub Pages serves it. `npm run test:e2e` builds first.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: SITE_URL,
    trace: 'off',
    // Some environments ship their own Chromium; point at it with PW_CHROMIUM_PATH.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node scripts/serve-dist.cjs dist 4321',
    url: SITE_URL,
    reuseExistingServer: true,
  },
});
