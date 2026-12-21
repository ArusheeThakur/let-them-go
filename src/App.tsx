import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from './animation/gsap';
import { COMPOSITION_HEIGHT, COMPOSITION_WIDTH } from './animation/constants';
import { Composition } from './components/Composition';
import { DevelopmentControls } from './components/DevelopmentControls';
import { installCaptureApi } from './captureApi';
import { readMode } from './mode';

const mode = readMode();

export default function App() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [timeline, setTimeline] = useState<gsap.core.Timeline | null>(null);

  // Fit 1920×1080 uniformly into the available area (letterbox, never crop).
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const fit = () => {
      const { width, height } = el.getBoundingClientRect();
      setScale(Math.min(width / COMPOSITION_WIDTH, height / COMPOSITION_HEIGHT));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (mode === 'capture') gsap.ticker.lagSmoothing(0);
  }, []);

  useEffect(() => {
    if (!timeline) return;
    return installCaptureApi(timeline, mode);
  }, [timeline]);

  return (
    <div className={`app app--${mode}`}>
      <div ref={viewportRef} className="viewport">
        <Composition scale={scale} paused={mode === 'capture'} onTimeline={setTimeline} />
      </div>
      {mode === 'dev' && timeline && <DevelopmentControls timeline={timeline} />}
    </div>
  );
}
