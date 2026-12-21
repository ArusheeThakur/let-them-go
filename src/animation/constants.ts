/** Logical composition size. All animation coordinates use this space. */
export const COMPOSITION_WIDTH = 1920;
export const COMPOSITION_HEIGHT = 1080;

export const FPS = 60;
/** Master timeline duration in seconds (one loop). */
export const DURATION = 9.5;
/** Exportable frames: 0 … TOTAL_FRAMES - 1. Frame TOTAL_FRAMES is the loop boundary (= frame 0). */
export const TOTAL_FRAMES = Math.round(DURATION * FPS); // 570

/** Storyboard markers. Timing only: visual content arrives in later stages. */
export const STORYBOARD = [
  { label: 'opening', time: 0.0 },
  { label: 'close-menu', time: 0.8 },
  { label: 'hero-transformation', time: 1.3 },
  { label: 'flock-departure', time: 2.5 },
  { label: 'peaceful-browser', time: 4.5 },
  { label: 'restore-shortcut', time: 5.5 },
  { label: 'flock-turnaround', time: 6.0 },
  { label: 'returning-flock', time: 6.5 },
  { label: 'restored-browser', time: 8.8 },
  { label: 'loop-end', time: 9.5 },
] as const;

export type StoryboardLabel = (typeof STORYBOARD)[number]['label'];

/** Phase active at a given loop time (last marker at or before t, excluding loop-end). */
export function phaseAt(seconds: number): StoryboardLabel {
  const t = ((seconds % DURATION) + DURATION) % DURATION;
  let phase: StoryboardLabel = STORYBOARD[0].label;
  for (const marker of STORYBOARD) {
    if (marker.label !== 'loop-end' && marker.time <= t + 1e-9) phase = marker.label;
  }
  return phase;
}

/** Frame number → seconds, quantised so seeking never accumulates float error. */
export function frameToTime(frame: number): number {
  return Math.round(frame) / FPS;
}
