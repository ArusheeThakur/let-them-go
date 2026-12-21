import { expect, test } from '@playwright/test';
import { openMode, watchProblems } from './helpers.ts';

// Runs against the Vite dev server, where React Strict Mode mounts, unmounts
// and remounts every component: exactly one master timeline must survive.
test('Strict Mode remount leaves exactly one master timeline', async ({ page }) => {
  const problems = watchProblems(page);
  for (const mode of ['public', 'dev', 'capture'] as const) {
    await openMode(page, mode);
    await page.waitForTimeout(300);
    const { activeTimelines } = await page.evaluate(() => window.__LET_THEM_GO__!.debug());
    expect(activeTimelines, mode).toBe(1);
  }
  expect(problems.errors).toEqual([]);
});

test('capture API is removed and recreated cleanly across remounts', async ({ page }) => {
  await openMode(page, 'capture');
  // Seeking works on the surviving instance after Strict Mode's remount.
  const t = await page.evaluate(() => {
    window.__LET_THEM_GO__!.seekFrame(342);
    return window.__LET_THEM_GO__!.time();
  });
  expect(t).toBeCloseTo(5.7, 10);
});
