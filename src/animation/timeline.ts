import { gsap } from './gsap';
import { DURATION, STORYBOARD } from './constants';

export interface TimelineTargets {
  /** Stage 0 only: small element that verifies animation and capture. */
  testElement: Element;
}

export interface MasterTimelineOptions {
  /** Capture mode starts paused at 0 and never autoplays. */
  paused: boolean;
}

/**
 * Builds the single deterministic master timeline. Every animation in the
 * project must be added here (or nested into it) so that playback and frame
 * export are driven by the same clock.
 */
export function createMasterTimeline(
  targets: TimelineTargets,
  { paused }: MasterTimelineOptions,
): gsap.core.Timeline {
  const tl = gsap.timeline({ paused, repeat: -1, data: 'master', defaults: { ease: 'none' } });

  for (const { label, time } of STORYBOARD) tl.addLabel(label, time);

  // --- Stage 0 test element: travels right and back, one full turn per loop,
  // so the state at 9.5 s equals the state at 0 s (seamless loop).
  const half = DURATION / 2;
  tl.fromTo(
    targets.testElement,
    { x: 0, rotation: 0 },
    { x: 1200, rotation: 180, duration: half, ease: 'sine.inOut' },
    0,
  ).to(targets.testElement, { x: 0, rotation: 360, duration: half, ease: 'sine.inOut' }, half);

  // Pin the duration to exactly DURATION regardless of which labels have content.
  tl.set({}, {}, DURATION);

  return tl;
}
