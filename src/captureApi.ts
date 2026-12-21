import { gsap, registeredPlugins } from './animation/gsap';
import { DURATION, FPS, TOTAL_FRAMES, frameToTime, phaseAt } from './animation/constants';
import type { AppMode } from './mode';
import type { LetThemGoApi } from './capture-api';

export function installCaptureApi(tl: gsap.core.Timeline, mode: AppMode): () => void {
  let ready = false;
  const loopTime = () => tl.time();
  const api: LetThemGoApi = {
    get ready() {
      return ready;
    },
    mode,
    duration: DURATION,
    fps: FPS,
    totalFrames: TOTAL_FRAMES,
    seek(seconds) {
      // totalTime keeps 9.5 distinct from 0 on a repeating timeline; render immediately.
      tl.pause();
      tl.totalTime(Math.min(Math.max(seconds, 0), DURATION), false);
    },
    seekFrame(frame) {
      api.seek(frameToTime(frame));
    },
    play: () => void tl.play(),
    pause: () => void tl.pause(),
    restart: () => void tl.restart(),
    isPlaying: () => !tl.paused(),
    time: loopTime,
    frame: () => Math.round(loopTime() * FPS),
    phase: () => phaseAt(loopTime()),
    debug: () => ({
      activeTimelines: gsap.globalTimeline
        .getChildren(false, false, true)
        .filter((child) => child.data === 'master').length,
      plugins: { ...registeredPlugins },
    }),
  };

  window.__LET_THEM_GO__ = api;
  let cancelled = false;
  void document.fonts.ready.then(() => {
    // One frame so layout and the initial timeline render have been painted.
    requestAnimationFrame(() => {
      if (!cancelled) ready = true;
    });
  });

  return () => {
    cancelled = true;
    if (window.__LET_THEM_GO__ === api) delete window.__LET_THEM_GO__;
  };
}
