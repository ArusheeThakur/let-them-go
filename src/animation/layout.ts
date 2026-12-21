/**
 * Stage 1 composition plan (approved 2026-12-21), in logical 1920×1080 coordinates.
 * Planning data only: nothing here is rendered or animated yet.
 * Measured from public/assets/landscape.jpg (2688×1512, scaled ×1/1.4).
 */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Floating frosted browser: centre-left, 60% of the composition width, 16:10. */
export const BROWSER: Rect = { x: 72, y: 216, width: 1152, height: 720 };

/** Key landscape features. */
export const LANDSCAPE = {
  /** Low golden-hour sun, off-frame left near the horizon; slightly backlit haze. */
  light: { from: 'left', elevationDeg: 15, glow: { x: 0, y: 560 } },
  /** Farthest ridge peaks and the general ridge line (sky meets mountains). */
  ridgePeaks: [
    { x: 290, y: 632 },
    { x: 590, y: 630 },
    { x: 1900, y: 637 },
  ],
  ridgeLineY: { left: 660, centre: 680, right: 665 },
  /** Meadow crest (grass meets distant hills) — rises left to right. */
  meadowCrest: [
    { x: 0, y: 900 },
    { x: 900, y: 860 },
    { x: 1920, y: 760 },
  ],
  trunk: { x: 1580, y: 440, width: 125, height: 400 },
  /** Canopy bounding box (outer sprays reach x≈860). */
  canopy: { x: 860, y: 0, width: 1060, height: 640 },
} as const;

/** Open sky for flight. */
export const SKY_ZONES = {
  /** Above the browser and left of the canopy: departure climb. */
  departure: { x: 0, y: 0, width: 860, height: 216 },
  /** Gap between canopy underside and the far ridges, right of the browser. */
  distantGap: { x: 1240, y: 560, width: 340, height: 120 },
  /** Behind and right of the trunk, above the right-hand ridges. */
  farRight: { x: 1710, y: 480, width: 210, height: 150 },
} as const;

export interface Perch {
  id: string;
  /** Contact point on the top surface of the branch (where the feet meet it). */
  x: number;
  y: number;
  /** Branch angle in degrees, screen space, clockwise-positive (descending to the right). */
  branchAngleDeg: number;
  /** Clear space above the contact point (width × height). */
  clearance: { width: number; height: number };
  /** Recommended perched bird length (beak to tail tip), side profile. */
  birdLength: number;
  facing: 'left' | 'right';
  priority: 'primary' | 'deferred';
  note: string;
}

export const PERCHES: Perch[] = [
  {
    id: 'P1',
    x: 1458,
    y: 374,
    branchAngleDeg: 4,
    clearance: { width: 110, height: 70 },
    birdLength: 84,
    facing: 'left',
    priority: 'primary',
    note: 'Main middle limb, thick and bare between blossom clusters; sky behind.',
  },
  {
    id: 'P2',
    x: 1548,
    y: 465,
    branchAngleDeg: -2,
    clearance: { width: 100, height: 60 },
    birdLength: 80,
    facing: 'left',
    priority: 'primary',
    note: 'Lower limb just before it joins the trunk; strongest silhouette.',
  },
  {
    id: 'P3',
    x: 1822,
    y: 457,
    branchAngleDeg: -2,
    clearance: { width: 90, height: 55 },
    birdLength: 72,
    facing: 'left',
    priority: 'primary',
    note: 'Right-hand limb, bare horizontal run against open sky.',
  },
];

/** Dropped for now (dense blossom above, close to the browser). Not part of the choreography. */
export const DEFERRED_PERCHES: Perch[] = [
  {
    id: 'P4',
    x: 1296,
    y: 242,
    branchAngleDeg: 7,
    clearance: { width: 90, height: 45 },
    birdLength: 70,
    facing: 'left',
    priority: 'deferred',
    note: 'Upper limb; denser blossom above; bird tail ends ~37 px from the browser edge.',
  },
];
