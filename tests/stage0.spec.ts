import { expect, test } from '@playwright/test';
import { openMode, pngSize, watchProblems } from './helpers.ts';

test.describe('A. environment', () => {
  test('GSAP plugins register from the installed gsap package', async ({ page }) => {
    await openMode(page, 'capture');
    const { plugins } = await page.evaluate(() => window.__LET_THEM_GO__!.debug());
    for (const name of ['gsap', 'MorphSVGPlugin', 'MotionPathPlugin', 'Flip']) {
      expect(plugins[name], name).toMatch(/^\d+\.\d+\.\d+/);
    }
  });
});

test.describe('B. runtime health', () => {
  for (const mode of ['public', 'dev', 'capture'] as const) {
    test(`no console errors or failed requests (${mode})`, async ({ page }) => {
      const problems = watchProblems(page);
      await openMode(page, mode);
      await page.waitForTimeout(500);
      expect(problems.errors).toEqual([]);
      expect(problems.failedRequests).toEqual([]);
    });
  }

  test('no third-party requests and no cookies', async ({ page, context }) => {
    const hosts = new Set<string>();
    page.on('request', (req) => hosts.add(new URL(req.url()).host));
    await openMode(page, 'public');
    expect([...hosts].filter((h) => h && h !== '127.0.0.1:4173')).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });
});

const VIEWPORTS = [
  { name: 'desktop 1920x1080', width: 1920, height: 1080 },
  { name: 'desktop 1440x900', width: 1440, height: 900 },
  { name: 'ultrawide 2560x1080', width: 2560, height: 1080 },
  { name: 'mobile portrait 390x844', width: 390, height: 844 },
  { name: 'mobile landscape 844x390', width: 844, height: 390 },
  { name: 'small mobile 320x568', width: 320, height: 568 },
];

test.describe('C. composition', () => {
  for (const vp of VIEWPORTS) {
    test(`16:9 fit, no overflow, scaled test element (${vp.name})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await openMode(page, 'public');
      await page.evaluate(() => window.__LET_THEM_GO__!.seek(0));
      const m = await page.evaluate(() => {
        const frame = document.querySelector('.stage-frame')!.getBoundingClientRect();
        const stage = document.querySelector('[data-testid=stage]') as HTMLElement;
        const dot = document.querySelector('[data-testid=test-element]')!.getBoundingClientRect();
        return {
          frameW: frame.width,
          frameH: frame.height,
          frameL: frame.left,
          frameT: frame.top,
          logicalW: stage.offsetWidth,
          logicalH: stage.offsetHeight,
          dotW: dot.width,
          dotLeft: dot.left - frame.left,
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
        };
      });
      const scale = Math.min(vp.width / 1920, vp.height / 1080);
      expect(m.logicalW).toBe(1920);
      expect(m.logicalH).toBe(1080);
      expect(m.frameW / m.frameH).toBeCloseTo(16 / 9, 2);
      expect(m.frameW).toBeCloseTo(1920 * scale, 0);
      expect(m.frameL).toBeGreaterThanOrEqual(-0.5);
      expect(m.frameT).toBeGreaterThanOrEqual(-0.5);
      expect(m.frameL + m.frameW).toBeLessThanOrEqual(vp.width + 0.5);
      expect(m.frameT + m.frameH).toBeLessThanOrEqual(vp.height + 0.5);
      expect(m.scrollW).toBeLessThanOrEqual(m.clientW);
      expect(m.dotW).toBeCloseTo(120 * scale, 0);
      expect(m.dotLeft).toBeCloseTo(300 * scale, 0);
    });
  }

  test('resizing does not change logical coordinates', async ({ page }) => {
    await openMode(page, 'capture');
    const read = () =>
      page.evaluate(() => {
        window.__LET_THEM_GO__!.seekFrame(200);
        return (document.querySelector('[data-testid=test-element]') as HTMLElement).style.transform;
      });
    const before = await read();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    expect(await read()).toBe(before);
  });
});

test.describe('D. animation', () => {
  test('duration, fps, frame count, labels', async ({ page }) => {
    await openMode(page, 'capture');
    const info = await page.evaluate(() => {
      const api = window.__LET_THEM_GO__!;
      return { duration: api.duration, fps: api.fps, totalFrames: api.totalFrames };
    });
    expect(info).toEqual({ duration: 9.5, fps: 60, totalFrames: 570 });
    const phases = await page.evaluate(() => {
      const api = window.__LET_THEM_GO__!;
      return [0, 0.8, 1.3, 2.5, 4.5, 5.5, 6.0, 6.5, 8.8, 9.49].map((t) => {
        api.seek(t);
        return api.phase();
      });
    });
    expect(phases).toEqual([
      'opening',
      'close-menu',
      'hero-transformation',
      'flock-departure',
      'peaceful-browser',
      'restore-shortcut',
      'flock-turnaround',
      'returning-flock',
      'restored-browser',
      'restored-browser',
    ]);
  });

  test('capture mode starts paused at zero, without controls', async ({ page }) => {
    await openMode(page, 'capture');
    await page.waitForTimeout(400);
    const state = await page.evaluate(() => ({
      playing: window.__LET_THEM_GO__!.isPlaying(),
      time: window.__LET_THEM_GO__!.time(),
    }));
    expect(state).toEqual({ playing: false, time: 0 });
    await expect(page.getByTestId('dev-controls')).toHaveCount(0);
  });

  test('public mode autoplays and hides controls', async ({ page }) => {
    await openMode(page, 'public');
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__LET_THEM_GO__!.time())).toBeGreaterThan(0.2);
    await expect(page.getByTestId('dev-controls')).toHaveCount(0);
  });

  test('play, pause and restart', async ({ page }) => {
    await openMode(page, 'capture');
    await page.evaluate(() => window.__LET_THEM_GO__!.play());
    await page.waitForTimeout(400);
    const t1 = await page.evaluate(() => window.__LET_THEM_GO__!.time());
    expect(t1).toBeGreaterThan(0.2);
    await page.evaluate(() => window.__LET_THEM_GO__!.pause());
    const t2 = await page.evaluate(() => window.__LET_THEM_GO__!.time());
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__LET_THEM_GO__!.time())).toBe(t2);
    await page.evaluate(() => {
      window.__LET_THEM_GO__!.seek(7);
      window.__LET_THEM_GO__!.restart();
    });
    const r = await page.evaluate(() => ({
      t: window.__LET_THEM_GO__!.time(),
      playing: window.__LET_THEM_GO__!.isPlaying(),
    }));
    expect(r.t).toBeLessThan(0.1);
    expect(r.playing).toBe(true);
  });

  test('dev controls: play/pause, restart, scrubber, readouts', async ({ page }) => {
    await openMode(page, 'dev');
    const controls = page.getByTestId('dev-controls');
    await expect(controls).toBeVisible();
    await controls.getByRole('button', { name: 'Pause' }).click();
    await expect(controls.getByRole('button', { name: 'Play' })).toBeVisible();
    await controls.getByLabel('Timeline scrubber').fill('300');
    await expect(controls).toContainText('5.000s / 9.5s · frame 300/570 · peaceful-browser');
    await controls.getByRole('button', { name: 'Restart' }).click();
    await expect(controls.getByRole('button', { name: 'Pause' })).toBeVisible();
    // Controls sit outside the composition.
    expect(await page.locator('[data-testid=stage] [data-testid=dev-controls]').count()).toBe(0);
  });

  test('forward and backward seeking land on identical states', async ({ page }) => {
    await openMode(page, 'capture');
    const states = await page.evaluate(() => {
      const api = window.__LET_THEM_GO__!;
      const el = document.querySelector('[data-testid=test-element]') as HTMLElement;
      const at = (f: number) => (api.seekFrame(f), el.style.transform);
      const fresh = at(120);
      at(480); // forward
      const afterBack = at(120); // backward
      at(0);
      const afterForward = at(120);
      return { fresh, afterBack, afterForward, time: api.time(), frame: api.frame() };
    });
    expect(states.afterBack).toBe(states.fresh);
    expect(states.afterForward).toBe(states.fresh);
    expect(states.time).toBe(2);
    expect(states.frame).toBe(120);
  });

  test('frame 0 and loop boundary (frame 570) render the same pixels', async ({ page }) => {
    await openMode(page, 'capture');
    await page.evaluate(() => window.__LET_THEM_GO__!.seekFrame(0));
    const a = await page.screenshot();
    await page.evaluate(() => window.__LET_THEM_GO__!.seekFrame(570));
    const b = await page.screenshot();
    expect(b.equals(a)).toBe(true);
  });

  test('repeated captures of the same frame are identical', async ({ page }) => {
    await openMode(page, 'capture');
    const shots: Buffer[] = [];
    for (const detour of [0, 400, 50, 569]) {
      await page.evaluate((d) => window.__LET_THEM_GO__!.seekFrame(d), detour);
      await page.evaluate(() => window.__LET_THEM_GO__!.seekFrame(285));
      shots.push(await page.screenshot());
    }
    for (const shot of shots.slice(1)) expect(shot.equals(shots[0])).toBe(true);
    // And a different frame really differs (guards against a frozen stage).
    await page.evaluate(() => window.__LET_THEM_GO__!.seekFrame(100));
    expect((await page.screenshot()).equals(shots[0])).toBe(false);
  });
});

test.describe('E. capture', () => {
  test('screenshots are exactly 1920x1080 at DPR 1 and contain no controls', async ({ page }) => {
    await openMode(page, 'capture');
    expect(await page.evaluate(() => window.devicePixelRatio)).toBe(1);
    const shot = await page.screenshot();
    expect(pngSize(shot)).toEqual({ width: 1920, height: 1080 });
    await expect(page.getByTestId('dev-controls')).toHaveCount(0);
    const frame = await page.locator('.stage-frame').boundingBox();
    expect(frame).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
  });
});
