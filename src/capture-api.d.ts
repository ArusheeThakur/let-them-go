/** Programmatic control surface used by the capture pipeline and tests. */
export interface LetThemGoApi {
  /** True once the timeline exists, fonts are loaded and the first frame is painted. */
  readonly ready: boolean;
  readonly mode: 'public' | 'dev' | 'capture';
  /** Loop duration in seconds (9.5). */
  readonly duration: number;
  readonly fps: number;
  /** Exportable frame count (570): frames 0 … 569. Frame 570 is the loop boundary. */
  readonly totalFrames: number;
  /** Pause and seek to a loop time in seconds (clamped to 0 … duration); renders synchronously. */
  seek(seconds: number): void;
  /** Pause and seek to a frame (0 … totalFrames). */
  seekFrame(frame: number): void;
  play(): void;
  pause(): void;
  restart(): void;
  isPlaying(): boolean;
  /** Current loop time in seconds. */
  time(): number;
  /** Current frame (rounded). */
  frame(): number;
  /** Current storyboard phase label. */
  phase(): string;
  /** Diagnostics for tests. */
  debug(): { activeTimelines: number; plugins: Record<string, string> };
}

declare global {
  interface Window {
    __LET_THEM_GO__?: LetThemGoApi;
  }
}
