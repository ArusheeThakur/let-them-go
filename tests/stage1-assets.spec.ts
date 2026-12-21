import { expect, test } from '@playwright/test';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BROWSER, LANDSCAPE, PERCHES } from '../src/animation/layout.ts';
import { openMode } from './helpers.ts';

const ROOT = join(import.meta.dirname, '..');
const ASSETS = [
  { file: 'landscape.jpg', type: 'image/jpeg', width: 2688, height: 1512 },
  { file: 'foreground-blossoms.png', type: 'image/png', width: 2688, height: 1512 },
];

test.describe('Stage 1 assets', () => {
  for (const a of ASSETS) {
    test(`${a.file}: production path resolves and decodes`, async ({ page }) => {
      await openMode(page, 'capture');
      const res = await page.request.get(`assets/${a.file}`);
      expect(res.status()).toBe(200);
      expect(res.headers()['content-type']).toContain(a.type);
      const body = await res.body();
      expect(body.length).toBe(statSync(join(ROOT, 'public', 'assets', a.file)).size);
      const size = await page.evaluate(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        return { width: img.naturalWidth, height: img.naturalHeight };
      }, `assets/${a.file}`);
      expect(size).toEqual({ width: a.width, height: a.height });
    });
  }

  test('build output contains production assets but not the swallow reference', () => {
    const dist = readdirSync(join(ROOT, 'dist', 'assets'));
    expect(dist).toContain('landscape.jpg');
    expect(dist).toContain('foreground-blossoms.png');
    expect(existsSync(join(ROOT, 'dist', 'reference'))).toBe(false);
    expect(dist.some((f) => f.includes('swallow'))).toBe(false);
  });

  test('landscape is exactly 16:9 and fills 1920×1080 without stretch or crop', async ({ page }) => {
    await openMode(page, 'capture');
    const r = await page.evaluate(async () => {
      const img = document.createElement('img');
      img.src = 'assets/landscape.jpg';
      img.style.cssText = 'position:absolute;inset:0;width:1920px;height:1080px;object-fit:contain';
      document.querySelector('[data-testid=stage]')!.prepend(img);
      await img.decode();
      const box = img.getBoundingClientRect();
      return { nw: img.naturalWidth, nh: img.naturalHeight, w: box.width, h: box.height };
    });
    expect(r.nw * 9).toBe(r.nh * 16); // exact 16:9
    expect(r.w).toBe(1920);
    expect(r.h).toBe(1080);
    // Same aspect ratio as the box ⇒ object-fit:contain draws edge-to-edge: no stretch, no crop.
    expect(r.nw / r.nh).toBe(r.w / r.h);
  });

  test('foreground blossoms have genuine alpha transparency', async ({ page }) => {
    await openMode(page, 'capture');
    const s = await page.evaluate(async () => {
      const img = new Image();
      img.src = 'assets/foreground-blossoms.png';
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let zero = 0;
      let full = 0;
      let partial = 0;
      for (let i = 3; i < d.length; i += 4) {
        if (d[i] === 0) zero++;
        else if (d[i] === 255) full++;
        else partial++;
      }
      const at = (x: number, y: number) => d[(y * c.width + x) * 4 + 3];
      return { zero, full, partial, total: c.width * c.height, corners: [at(c.width - 1, 0), at(0, c.height - 1), at(c.width - 1, c.height - 1)] };
    });
    expect(s.zero / s.total).toBeGreaterThan(0.9);
    expect(s.full).toBeGreaterThan(100_000);
    expect(s.partial).toBeGreaterThan(10_000); // anti-aliased edges, not a hard mask
    expect(s.corners).toEqual([0, 0, 0]);
  });
});

test.describe('Stage 1 layout plan', () => {
  const right = BROWSER.x + BROWSER.width;

  test('browser is centre-left, 60–65% of width, inside the frame', () => {
    expect(BROWSER.width / 1920).toBeGreaterThanOrEqual(0.6);
    expect(BROWSER.width / 1920).toBeLessThanOrEqual(0.65);
    expect(BROWSER.x + BROWSER.width / 2).toBeLessThan(960);
    expect(BROWSER.y).toBeGreaterThan(0);
    expect(BROWSER.y + BROWSER.height).toBeLessThan(1080);
  });

  test('trunk and every perch (with bird length) stay clear of the browser', () => {
    expect(LANDSCAPE.trunk.x).toBeGreaterThan(right);
    for (const p of PERCHES) expect(p.x - p.birdLength / 2, p.id).toBeGreaterThan(right);
  });

  test('approved primary perches P1–P3 inside the canopy', () => {
    expect(PERCHES.map((p) => `${p.id}:${p.priority}`)).toEqual(['P1:primary', 'P2:primary', 'P3:primary']);
    const c = LANDSCAPE.canopy;
    for (const p of PERCHES) {
      expect(p.x).toBeGreaterThan(c.x);
      expect(p.x).toBeLessThan(c.x + c.width);
      expect(p.y).toBeLessThan(c.y + c.height);
    }
  });
});
