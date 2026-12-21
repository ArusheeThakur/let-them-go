import type { Page } from '@playwright/test';

export interface Problems {
  errors: string[];
  failedRequests: string[];
}

/** Records console errors, uncaught exceptions and failed / 4xx-5xx requests. */
export function watchProblems(page: Page): Problems {
  const problems: Problems = { errors: [], failedRequests: [] };
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.errors.push(msg.text());
  });
  page.on('pageerror', (err) => problems.errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => problems.failedRequests.push(`${req.url()} ${req.failure()?.errorText}`));
  page.on('response', (res) => {
    if (res.status() >= 400) problems.failedRequests.push(`${res.url()} HTTP ${res.status()}`);
  });
  return problems;
}

export async function openMode(page: Page, mode: 'public' | 'dev' | 'capture') {
  await page.goto(mode === 'public' ? './' : `./?mode=${mode}`);
  await page.waitForFunction(() => window.__LET_THEM_GO__?.ready === true);
}

/** Width and height from a PNG's IHDR chunk. */
export function pngSize(png: Buffer): { width: number; height: number } {
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}
