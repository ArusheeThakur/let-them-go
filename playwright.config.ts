import { defineConfig, devices } from '@playwright/test';

const PREVIEW = 'http://127.0.0.1:4173/let-them-go/';
const DEV = 'http://127.0.0.1:5173/let-them-go/';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
  projects: [
    // Production build, served under the same base path as GitHub Pages.
    { name: 'preview', testMatch: /(stage0|stage1-assets)\.spec\.ts/, use: { baseURL: PREVIEW } },
    // Dev server: React Strict Mode double-mount is active only here.
    { name: 'dev', testMatch: /remount\.spec\.ts/, use: { baseURL: DEV } },
  ],
  webServer: [
    {
      command: 'npx vite build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
      url: PREVIEW,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'npx vite --host 127.0.0.1 --port 5173 --strictPort',
      url: DEV,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
