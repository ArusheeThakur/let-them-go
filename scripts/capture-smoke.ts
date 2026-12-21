/**
 * Stage 0 capture-pipeline smoke test.
 *
 *   npm run build && node scripts/capture-smoke.ts
 *
 * Serves dist/ with `vite preview`, opens capture mode in the cached Playwright
 * Chromium at 1920×1080 / DPR 1, seeks frames through window.__LET_THEM_GO__,
 * checks determinism on decoded pixels (via FFmpeg), encodes a short H.264 clip
 * and verifies it with FFprobe. Also saves review screenshots (desktop, mobile,
 * capture mode). All output goes to git-ignored folders (renders/, review/).
 */
import { chromium, type Page } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const PORT = 4174;
const BASE = `http://127.0.0.1:${PORT}/let-them-go/`;
const FRAMES_DIR = join(ROOT, 'renders', 'smoke', 'frames');
const CLIP = join(ROOT, 'renders', 'smoke', 'smoke-test.mp4');
const REVIEW = join(ROOT, 'review', 'stage-0');
const CLIP_FRAMES = 60; // 1 second at 60 fps
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const FFPROBE = '/opt/homebrew/bin/ffprobe';

const results: { check: string; pass: boolean; detail: string }[] = [];
const record = (check: string, pass: boolean, detail: string) => {
  results.push({ check, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${check} — ${detail}`);
};

/** SHA-256 of the decoded RGBA pixels of a PNG (independent of PNG encoding). */
function pixelHash(png: Buffer): string {
  const raw = execFileSync(FFMPEG, ['-v', 'error', '-i', 'pipe:0', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'], {
    input: png,
    maxBuffer: 64 * 1024 * 1024,
  });
  return createHash('sha256').update(raw).digest('hex');
}

async function waitForServer(url: string, ms = 30_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`server did not start: ${url}`);
}

async function seekAndShoot(page: Page, frame: number): Promise<Buffer> {
  await page.evaluate((f) => window.__LET_THEM_GO__!.seekFrame(f), frame);
  return page.screenshot({ animations: 'disabled', caret: 'hide' });
}

const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: 'ignore',
});

try {
  await waitForServer(BASE);
  rmSync(join(ROOT, 'renders', 'smoke'), { recursive: true, force: true });
  mkdirSync(FRAMES_DIR, { recursive: true });
  mkdirSync(REVIEW, { recursive: true });

  const browser = await chromium.launch();
  record('cached Chromium launches', true, `${chromium.executablePath()} (version ${browser.version()})`);

  // ---------- capture mode ----------
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${BASE}?mode=capture`);
  await page.waitForFunction(() => window.__LET_THEM_GO__?.ready === true);
  const fontsStatus = await page.evaluate(async () => (await document.fonts.ready).status);
  record('composition loads in capture mode; fonts ready', fontsStatus === 'loaded', `document.fonts.status=${fontsStatus}`);

  const env = await page.evaluate(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: window.devicePixelRatio,
    controls: document.querySelectorAll('[data-testid=dev-controls]').length,
    playing: window.__LET_THEM_GO__!.isPlaying(),
    time: window.__LET_THEM_GO__!.time(),
  }));
  record('viewport 1920×1080, DPR 1', env.w === 1920 && env.h === 1080 && env.dpr === 1, JSON.stringify(env));
  record('starts paused at t=0', !env.playing && env.time === 0, `playing=${env.playing} time=${env.time}`);
  record('no development controls in capture DOM', env.controls === 0, `dev-controls elements: ${env.controls}`);

  // Determinism: frame 285 captured after different seek histories.
  const hashes = new Set<string>();
  for (const detour of [0, 500, 10, 569]) {
    await seekAndShoot(page, detour);
    hashes.add(pixelHash(await seekAndShoot(page, 285)));
  }
  record('repeated captures of frame 285 are pixel-identical', hashes.size === 1, `4 captures, ${hashes.size} distinct decoded-pixel hash(es)`);

  // Backward seek: 480 → 120 equals a fresh 120.
  const fresh120 = pixelHash(await seekAndShoot(page, 120));
  await seekAndShoot(page, 480);
  const back120 = pixelHash(await seekAndShoot(page, 120));
  record('backward seek (480 → 120) matches fresh frame 120', fresh120 === back120, `${fresh120.slice(0, 12)} vs ${back120.slice(0, 12)}`);

  const f0 = pixelHash(await seekAndShoot(page, 0));
  const f570 = pixelHash(await seekAndShoot(page, 570));
  record('frame 0 equals loop boundary (frame 570)', f0 === f570, `${f0.slice(0, 12)} vs ${f570.slice(0, 12)}`);
  const f285 = [...hashes][0];
  record('frames actually change (0 ≠ 285)', f0 !== f285, `${f0.slice(0, 12)} vs ${f285.slice(0, 12)}`);

  // Sample stills for review.
  for (const f of [0, 142, 285, 427, 569]) {
    writeFileSync(join(REVIEW, `capture-frame-${String(f).padStart(3, '0')}.png`), await seekAndShoot(page, f));
  }

  // Short sequence for FFmpeg: frames 0 … 59.
  for (let f = 0; f < CLIP_FRAMES; f++) {
    writeFileSync(join(FRAMES_DIR, `frame-${String(f).padStart(4, '0')}.png`), await seekAndShoot(page, f));
  }
  const probe0 = execFileSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', join(FRAMES_DIR, 'frame-0000.png')]).toString().trim();
  record('screenshot PNG is 1920×1080', probe0 === '1920,1080', `ffprobe frame-0000.png → ${probe0}`);
  record('no page errors during capture', errors.length === 0, errors.join(' | ') || 'none');
  await context.close();

  // ---------- review screenshots (public + dev modes) ----------
  const views = [
    { name: 'desktop-public-1440x900', mode: '', width: 1440, height: 900 },
    { name: 'desktop-dev-1440x900', mode: '?mode=dev', width: 1440, height: 900 },
    { name: 'mobile-public-390x844', mode: '', width: 390, height: 844, dpr: 3 },
    { name: 'mobile-landscape-public-844x390', mode: '', width: 844, height: 390, dpr: 3 },
  ];
  for (const v of views) {
    const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.dpr ?? 1, isMobile: !!v.dpr, hasTouch: !!v.dpr });
    const p = await ctx.newPage();
    await p.goto(BASE + v.mode);
    await p.waitForFunction(() => window.__LET_THEM_GO__?.ready === true);
    await p.evaluate(() => window.__LET_THEM_GO__!.seekFrame(142));
    await p.screenshot({ path: join(REVIEW, `${v.name}.png`) });
    await ctx.close();
  }
  await browser.close();

  // ---------- encode + verify ----------
  const encodeArgs = ['-y', '-v', 'error', '-framerate', '60', '-i', join(FRAMES_DIR, 'frame-%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', '-r', '60', CLIP];
  console.log(`\n$ ffmpeg ${encodeArgs.join(' ')}`);
  execFileSync(FFMPEG, encodeArgs, { stdio: 'inherit' });
  const probeArgs = ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,profile,width,height,r_frame_rate,avg_frame_rate,pix_fmt,nb_read_frames,duration', '-of', 'json', CLIP];
  console.log(`$ ffprobe ${probeArgs.join(' ')}`);
  const stream = JSON.parse(execFileSync(FFPROBE, probeArgs).toString()).streams[0];
  console.log(JSON.stringify(stream, null, 2));
  record('FFmpeg encodes H.264', stream.codec_name === 'h264', `codec=${stream.codec_name} profile=${stream.profile} pix_fmt=${stream.pix_fmt}`);
  record('clip is 1920×1080', stream.width === 1920 && stream.height === 1080, `${stream.width}×${stream.height}`);
  record('clip is 60 fps', stream.r_frame_rate === '60/1' && stream.avg_frame_rate === '60/1', `r=${stream.r_frame_rate} avg=${stream.avg_frame_rate}`);
  record(`clip has ${CLIP_FRAMES} frames`, Number(stream.nb_read_frames) === CLIP_FRAMES, `nb_read_frames=${stream.nb_read_frames} duration=${stream.duration}s`);
} catch (err) {
  record('smoke test ran to completion', false, String(err));
} finally {
  server.kill();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
mkdirSync(join(ROOT, 'renders', 'smoke'), { recursive: true });
writeFileSync(join(ROOT, 'renders', 'smoke', 'results.json'), JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
