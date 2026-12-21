import { useRef } from 'react';
import { useGSAP } from '../animation/gsap';
import { createMasterTimeline } from '../animation/timeline';
import { COMPOSITION_HEIGHT, COMPOSITION_WIDTH } from '../animation/constants';

interface CompositionProps {
  /** Uniform scale from logical 1920×1080 to the screen. Never touches animated elements. */
  scale: number;
  paused: boolean;
  onTimeline: (tl: gsap.core.Timeline | null) => void;
}

/** The 1920×1080 logical stage. Everything exported as video lives in here. */
export function Composition({ scale, paused, onTimeline }: CompositionProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const testRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!testRef.current) return;
      const tl = createMasterTimeline({ testElement: testRef.current }, { paused });
      onTimeline(tl);
      // useGSAP reverts (kills) the timeline on unmount / Strict Mode remount.
      return () => onTimeline(null);
    },
    { scope: stageRef, dependencies: [paused, onTimeline] },
  );

  return (
    <div
      className="stage-frame"
      style={{ width: COMPOSITION_WIDTH * scale, height: COMPOSITION_HEIGHT * scale }}
    >
      <div
        ref={stageRef}
        className="stage"
        data-testid="stage"
        style={{
          width: COMPOSITION_WIDTH,
          height: COMPOSITION_HEIGHT,
          transform: `scale(${scale})`,
        }}
      >
        <h1 className="stage-title">Let Them Go</h1>
        <p className="stage-subtitle">stage 0 · composition foundation</p>
        <div ref={testRef} className="test-element" data-testid="test-element" />
      </div>
    </div>
  );
}
