# Let Them Go

> closed all my tabs. restored previous session.

A short creative-coding loop: an overcrowded browser window floats in a mountain meadow,
its tabs fold into origami swallows and fly away, then Cmd + Shift + T calls them back.

**Status: Stage 0** — project infrastructure and deterministic animation foundation only.
The page currently shows a placeholder title and a small test element.

## Composition

| | |
|---|---|
| Logical size | 1920 × 1080 (16:9), uniformly scaled to fit, letterboxed |
| Frame rate | 60 fps |
| Duration | 9.5 s (one loop) = 570 frames (0–569); frame 570 is the loop boundary = frame 0 |

One GSAP master timeline (`src/animation/timeline.ts`) drives both playback and export.
Storyboard labels live in `src/animation/constants.ts`.

## Modes

| URL | Behaviour |
|---|---|
| `/` | Public: autoplay, loop, no controls |
| `/?mode=dev` | Development controls below the stage (play/pause, restart, scrubber, time, frame, phase) |
| `/?mode=capture` | Paused at 0, no controls, no autoplay, lag smoothing off: for frame export |

## Capture API

`window.__LET_THEM_GO__` (typed in `src/capture-api.d.ts`):

| Member | |
|---|---|
| `ready` | `true` once the timeline exists, fonts are loaded and a frame has painted |
| `duration`, `fps`, `totalFrames` | `9.5`, `60`, `570` |
| `seek(seconds)` / `seekFrame(n)` | Pause and render that exact state synchronously |
| `play()`, `pause()`, `restart()`, `isPlaying()` | Playback |
| `time()`, `frame()`, `phase()` | Current loop time, frame, storyboard phase |

## Commands

```sh
npm ci
npm run dev            # http://localhost:5173/let-them-go/?mode=dev
npm run typecheck
npm run lint
npm run build          # dist/, base path /let-them-go/
npm test               # Playwright acceptance tests (cached Chromium, @playwright/test 1.66.0)
npm run build && npm run capture:smoke   # capture + FFmpeg/FFprobe smoke test → renders/smoke/, review/stage-0/
```

Requires Node 26 and FFmpeg/FFprobe at `/opt/homebrew/bin` for the capture smoke test.

## Privacy

No analytics, cookies, tracking, external requests or visitor data. No real browser tabs are
accessed: every tab in the piece is a fictional, locally defined visual element.
