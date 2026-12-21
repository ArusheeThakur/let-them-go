/**
 * Stage 1 planning artifacts (not final visuals).
 *
 *   node scripts/stage1-review.ts
 *
 * Renders the composition plan from src/animation/layout.ts over the production
 * landscape with headless Chromium, and writes to review/stage-1/ (git-ignored):
 *   annotated-landscape.png   browser bounds, sky zones, flight paths, perches
 *   perch-zooms.png           3× crops around each perch with bird ghosts
 *   plan-metrics.json         measured overlap / clearance numbers
 */
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BROWSER, LANDSCAPE, PERCHES, SKY_ZONES, type Perch, type Rect } from '../src/animation/layout.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'review', 'stage-1');
const LANDSCAPE_FILE = join(ROOT, 'public', 'assets', 'landscape.jpg');
const FFMPEG = '/opt/homebrew/bin/ffmpeg';
mkdirSync(OUT, { recursive: true });

// ---------- measurements on the landscape at logical resolution ----------
const W = 1920;
const H = 1080;
const rgb = execFileSync(FFMPEG, ['-v', 'error', '-i', LANDSCAPE_FILE, '-vf', `scale=${W}:${H}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { maxBuffer: 64 << 20 });
const px = (x: number, y: number) => {
  const i = (y * W + x) * 3;
  return [rgb[i], rgb[i + 1], rgb[i + 2]] as const;
};
/** Crude tree mask: darker than the clear sky at x=300 on the same row, or pinker than it. */
const isTree = (x: number, y: number) => {
  const [r, g, b] = px(x, y);
  const [sr, sg, sb] = px(300, y);
  const dark = (r + g + b) / 3 < (sr + sg + sb) / 3 - 45;
  const pink = r - g > sr - sg + 18 && r - b > sr - sb + 8;
  return dark || pink;
};
const inRect = (x: number, y: number, r: Rect) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;
let treePx = 0;
let treeUnderBrowser = 0;
for (let y = 0; y < 640; y++)
  for (let x = 700; x < W; x++)
    if (isTree(x, y)) {
      treePx++;
      if (inRect(x, y, BROWSER)) treeUnderBrowser++;
    }
const browserRight = BROWSER.x + BROWSER.width;
const trunk = LANDSCAPE.trunk;
const perchMetrics = PERCHES.map((p) => ({
  id: p.id,
  distanceFromBrowserEdge: Math.round(p.x - p.birdLength / 2 - browserRight),
  outsideBrowser: !inRect(p.x, p.y, BROWSER) && p.x - p.birdLength / 2 > browserRight,
  // Contact point should sit on dark branch pixels (within 4 px below the top surface).
  onBranch: [0, 1, 2, 3, 4].some((dy) => {
    const [r, g, b] = px(p.x, p.y + dy);
    return (r + g + b) / 3 < 150;
  }),
}));
const metrics = {
  browser: { ...BROWSER, widthPctOfComposition: +(100 * BROWSER.width / W).toFixed(1), right: browserRight, bottom: BROWSER.y + BROWSER.height },
  canopyMaskPixels: treePx,
  canopyMaskPixelsUnderBrowser: treeUnderBrowser,
  canopyCoveredPct: +(100 * treeUnderBrowser / treePx).toFixed(1),
  trunkClearOfBrowser: trunk.x > browserRight,
  trunkGapPx: trunk.x - browserRight,
  perches: perchMetrics,
};
writeFileSync(join(OUT, 'plan-metrics.json'), JSON.stringify(metrics, null, 2));
console.log(JSON.stringify(metrics, null, 2));

// ---------- SVG overlay ----------
/** Simplified side-profile swallow (beak → tail tip = 1), feet contact at (0.4, 0), facing left. */
const BODY = [[0, -0.2], [0.08, -0.27], [0.2, -0.26], [0.55, -0.2], [1, -0.17], [0.66, -0.12], [0.96, -0.07], [0.56, -0.06], [0.4, 0], [0.16, -0.1]];
const WING = [[0.2, -0.26], [0.88, -0.22], [0.42, -0.13]];
const ghost = (p: Perch, colour: string) => {
  const flip = p.facing === 'right' ? -1 : 1;
  const pts = (shape: number[][]) => shape.map(([u, v]) => `${((u - 0.4) * p.birdLength * flip).toFixed(1)},${(v * p.birdLength).toFixed(1)}`).join(' ');
  return `<g transform="translate(${p.x} ${p.y}) rotate(${p.branchAngleDeg})">
    <polygon points="${pts(BODY)}" fill="${colour}" fill-opacity="0.85" stroke="#4a3b3b" stroke-width="1"/>
    <polygon points="${pts(WING)}" fill="#ffffff" fill-opacity="0.55" stroke="#4a3b3b" stroke-width="0.8"/>
  </g>`;
};
const PASTELS = ['#d9a5a0', '#efd98f', '#a9bf9c', '#a7c4dc', '#bfaed6', '#f3ecdc'];
const rect = (r: Rect, stroke: string, fill: string, dash = '') =>
  `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" fill="${fill}" stroke="${stroke}" stroke-width="3" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
const label = (x: number, y: number, text: string, size = 20, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" paint-order="stroke" stroke="rgba(0,0,0,.65)" stroke-width="4" fill="#fff">${text}</text>`;

const b = BROWSER;
const overlay = `
  ${rect(SKY_ZONES.departure, '#7fd1ff', 'rgba(127,209,255,.16)', '10 8')}
  ${label(SKY_ZONES.departure.x + 16, 34, 'OPEN SKY · departure climb (0–860, 0–216)')}
  ${rect(SKY_ZONES.distantGap, '#7fd1ff', 'rgba(127,209,255,.16)', '10 8')}
  ${label(SKY_ZONES.distantGap.x + 8, SKY_ZONES.distantGap.y - 10, 'distant gap · flock banks here', 17)}
  ${rect(SKY_ZONES.farRight, '#7fd1ff', 'rgba(127,209,255,.16)', '10 8')}
  ${label(SKY_ZONES.farRight.x + 6, SKY_ZONES.farRight.y + SKY_ZONES.farRight.height + 22, 'far-right sky', 17)}

  <polyline points="0,${LANDSCAPE.ridgeLineY.left} 290,632 450,659 590,630 800,684 1000,677 1300,690 1550,685 1800,670 1900,637" fill="none" stroke="#ffd36b" stroke-width="2.5" stroke-dasharray="6 6"/>
  ${label(1250, 735, 'far ridge line y≈630–690', 17)}
  <polyline points="${LANDSCAPE.meadowCrest.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="#b6f08a" stroke-width="2.5" stroke-dasharray="6 6"/>
  ${label(1300, 800, 'meadow crest', 17)}

  ${rect(LANDSCAPE.canopy, '#ff9ccf', 'none', '4 6')}
  ${label(LANDSCAPE.canopy.x + LANDSCAPE.canopy.width - 12, 30, 'canopy (outer sprays to x≈860)', 17, 'end')}
  ${rect(LANDSCAPE.trunk, '#ff9ccf', 'rgba(255,156,207,.12)')}
  ${label(trunk.x + trunk.width / 2, trunk.y + trunk.height + 24, 'trunk', 17, 'middle')}

  <!-- light direction -->
  <g stroke="#ffe08a" stroke-width="4" fill="#ffe08a">
    <line x1="24" y1="520" x2="150" y2="470"/><polygon points="150,470 128,468 140,488" />
  </g>
  ${label(20, 555, 'LIGHT: low sun, off-frame left (~15°)', 18)}

  <!-- browser plan -->
  <rect x="${b.x + 14}" y="${b.y + 22}" width="${b.width}" height="${b.height}" rx="22" fill="rgba(60,40,30,.18)"/>
  <rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="22" fill="rgba(255,250,244,.42)" stroke="#ffffff" stroke-width="3"/>
  <rect x="${b.x}" y="${b.y}" width="${b.width}" height="58" rx="22" fill="rgba(255,255,255,.35)"/>
  ${Array.from({ length: 7 }, (_, i) => `<rect x="${b.x + 96 + i * 146}" y="${b.y + 12}" width="138" height="40" rx="10" fill="${PASTELS[i % 6]}" fill-opacity=".9"/>`).join('')}
  ${label(b.x + b.width / 2, b.y + b.height / 2 - 10, 'FROSTED BROWSER (plan)', 34, 'middle')}
  ${label(b.x + b.width / 2, b.y + b.height / 2 + 28, `${b.width}×${b.height} at (${b.x}, ${b.y}) · 60% width · 16:10`, 22, 'middle')}
  ${label(b.x + b.width / 2, b.y + b.height / 2 + 60, 'shadow falls down-right (light from left)', 18, 'middle')}

  <!-- flight paths -->
  <g fill="none" stroke-width="3.5" stroke-linecap="round">
    <path d="M 380 236 C 300 120, 420 40, 640 60 S 860 150, 820 210" stroke="#ffffff" stroke-dasharray="2 10"/>
    <path d="M 760 236 C 700 110, 560 70, 420 120" stroke="#ffffff" stroke-dasharray="2 10"/>
    <path d="M 1150 330 C 1220 420, 1300 560, 1420 630" stroke="#c9b6ff" stroke-dasharray="14 8"/>
    <path d="M 1420 630 C 1520 670, 1560 610, 1490 600" stroke="#c9b6ff" stroke-dasharray="4 6"/>
    <path d="M 1180 250 C 1300 190, 1400 260, ${PERCHES[0].x} ${PERCHES[0].y - 8}" stroke="#ffb37a"/>
    <path d="M 1200 300 C 1380 300, 1470 380, ${PERCHES[1].x} ${PERCHES[1].y - 8}" stroke="#ffb37a"/>
    <path d="M 1190 380 C 1500 300, 1720 380, ${PERCHES[2].x} ${PERCHES[2].y - 8}" stroke="#ffb37a"/>
  </g>
  ${label(430, 160, 'near flock: climb & glide', 17)}
  ${label(1235, 470, 'distant glide (shrinks)', 17)}
  ${label(1300, 175, 'perch approaches', 17)}

  <!-- perches -->
  ${PERCHES.map((p, i) => `
    ${ghost(p, PASTELS[i])}
    <circle cx="${p.x}" cy="${p.y}" r="5" fill="#ff3b6b" stroke="#fff" stroke-width="2"/>
    ${label(p.x, p.y + 34, `${p.id} (${p.x}, ${p.y}) ${p.branchAngleDeg > 0 ? '+' : ''}${p.branchAngleDeg}°`, 17, 'middle')}`).join('')}

  <!-- legend -->
  <rect x="24" y="980" width="1100" height="80" rx="10" fill="rgba(0,0,0,.55)"/>
  <text x="44" y="1012" font-size="18" fill="#fff">STAGE 1 PLANNING OVERLAY — not final visuals · logical 1920×1080</text>
  <text x="44" y="1042" font-size="16" fill="#ddd">white: near flock · violet: distant flock · orange: perch approaches · pink dots: perch contact points · ghosts: bird scale &amp; facing</text>`;

const landscape = `data:image/jpeg;base64,${readFileSync(LANDSCAPE_FILE).toString('base64')}`;
const page = (body: string) => `<!doctype html><body style="margin:0;background:#111"><svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080" style="display:block;font-family:-apple-system,Helvetica,sans-serif"><image href="${landscape}" x="0" y="0" width="1920" height="1080" preserveAspectRatio="none"/>${body}</svg></body>`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
await p.setContent(page(overlay));
await p.screenshot({ path: join(OUT, 'annotated-landscape.png') });

// ---------- perch zoom sheet: 3× crops ----------
const zoom = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 3 });
const zp = await zoom.newPage();
const ticks = PERCHES.map((q) => `<line x1="${q.x - 60}" y1="${q.y}" x2="${q.x + 60}" y2="${q.y}" stroke="#ff3b6b" stroke-width="0.6" stroke-dasharray="2 2" transform="rotate(${q.branchAngleDeg} ${q.x} ${q.y})"/>`).join('');
await zp.setContent(page(`${PERCHES.map((q, i) => ghost(q, PASTELS[i])).join('')}${ticks}${PERCHES.map((q) => `<circle cx="${q.x}" cy="${q.y}" r="2" fill="#ff3b6b"/>`).join('')}`));
const crops: string[] = [];
for (const q of PERCHES) {
  const clip = { x: q.x - 90, y: q.y - 70, width: 180, height: 110 };
  crops.push(`data:image/png;base64,${(await zp.screenshot({ clip })).toString('base64')}`);
}
// Plain crops (no ghost) to judge the branch itself.
const plain = await zoom.newPage();
await plain.setContent(page(PERCHES.map((q) => `<circle cx="${q.x}" cy="${q.y}" r="1.6" fill="#ff3b6b"/>`).join('')));
const plainCrops: string[] = [];
for (const q of PERCHES) plainCrops.push(`data:image/png;base64,${(await plain.screenshot({ clip: { x: q.x - 90, y: q.y - 70, width: 180, height: 110 } })).toString('base64')}`);
const sheet = await browser.newContext({ viewport: { width: 1140, height: 1440 }, deviceScaleFactor: 1 });
const sp = await sheet.newPage();
await sp.setContent(`<body style="margin:0;background:#1d1b19;color:#eee;font:16px -apple-system,Helvetica,sans-serif">
  ${PERCHES.map((q, i) => `<div style="display:flex;gap:12px;padding:10px 12px 0">
    <div><img src="${plainCrops[i]}" width="540" height="330"><div>${q.id} branch only — contact (${q.x}, ${q.y})</div></div>
    <div><img src="${crops[i]}" width="540" height="330"><div>${q.id} with ${q.birdLength}px ghost, ${q.branchAngleDeg}°, faces ${q.facing}</div></div></div>`).join('')}
</body>`);
await sp.screenshot({ path: join(OUT, 'perch-zooms.png'), fullPage: true });
await browser.close();
console.log(`wrote ${OUT}/annotated-landscape.png, perch-zooms.png, plan-metrics.json`);
