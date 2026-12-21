import { useEffect, useState } from 'react';
import { gsap } from '../animation/gsap';
import { DURATION, FPS, TOTAL_FRAMES, phaseAt } from '../animation/constants';

interface DevelopmentControlsProps {
  timeline: gsap.core.Timeline;
}

/** Development-only HUD, rendered outside the composition so it never appears in frames. */
export function DevelopmentControls({ timeline }: DevelopmentControlsProps) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(!timeline.paused());

  // Reads the timeline for display only; it never drives animation.
  useEffect(() => {
    const update = () => {
      setTime(timeline.time());
      setPlaying(!timeline.paused());
    };
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, [timeline]);

  const frame = Math.round(time * FPS);

  return (
    <div className="dev-controls" data-testid="dev-controls">
      <button type="button" onClick={() => (playing ? timeline.pause() : timeline.play())}>
        {playing ? 'Pause' : 'Play'}
      </button>
      <button type="button" onClick={() => timeline.restart()}>
        Restart
      </button>
      <input
        type="range"
        aria-label="Timeline scrubber"
        min={0}
        max={TOTAL_FRAMES}
        step={1}
        value={frame}
        onChange={(event) => {
          timeline.pause();
          timeline.totalTime(Number(event.target.value) / FPS, false);
        }}
      />
      <span className="dev-readout">
        {time.toFixed(3)}s / {DURATION}s · frame {String(frame).padStart(3, '0')}/{TOTAL_FRAMES} ·{' '}
        {phaseAt(time)}
      </span>
    </div>
  );
}
