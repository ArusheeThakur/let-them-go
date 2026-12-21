# Let Them Go

Creative coding animation project. Work in gated stages: do only what the current
request asks, then stop and report. Never begin the next stage unasked.

## Concept
An overcrowded browser window floats inside a cinematic mountain meadow. The user closes
all their tabs; the tabs fold into delicate pastel origami swallows and fly away into the
landscape. After a brief moment of peace the user presses Cmd + Shift + T: the flock
abruptly turns around, rushes back and unfolds into the original tabs.
Caption: "closed all my tabs. restored previous session."
A cherry blossom tree stands on the right of the landscape; several swallows briefly perch on it.
Must be visually beautiful, understandable without sound, and seamlessly loopable.
Prioritize visual quality and simplicity over technical complexity (total budget 2–3 hours).

## Specifications
- Composition 1920 × 1080 (16:9), 60 FPS, exactly 9.5 s = 570 frames.
- Public experience: responsive, autoplaying, looping. Final video: H.264 MP4.
- Repository: let-them-go (GitHub, public preferred). Deployment: GitHub Pages via Actions.

## Storyboard labels (master timeline markers)
0.0 opening · 0.8 close menu · 1.3 hero transformation · 2.5 flock departure ·
4.5 peaceful browser · 5.5 restore shortcut · 6.0 flock turnaround · 6.5 returning flock ·
8.8 restored browser · 9.5 loop end.
Timeline duration must stay exactly 9.5 s even when some labels have no animations yet.

Updated creative storyboard (Stage 1; labels above unchanged):
- 1.3–4.5 s: tabs transform into paper swallows and fly away.
- 4.5–5.5 s: three swallows settle briefly on exposed branches (perches P1–P3 below);
  the others keep gliding (distant flock in the gap under the canopy).
- 5.5–6.0 s: restore shortcut (Cmd + Shift + T) appears.
- 6.0–6.5 s: perched birds take off while the distant flock banks.
- 6.5–8.8 s: birds return and unfold into the original tabs.
- Perching is hand-choreographed on the master timeline: no physics, collision detection or
  procedural landing. If perching proves unconvincing, fall back to the gliding choreography.

## Status (2026-12-21)
- Stage 0 (infrastructure + deterministic foundation) COMPLETE (commit 9c7be3c): all 23
  Playwright tests and 15 capture smoke checks pass. Repo: github.com/ArusheeThakur/let-them-go
  (public); live at https://arusheethakur.github.io/let-them-go/ via GitHub Actions.
- Accepted, not blockers (do not fix unless asked): dev-mode readout lags one tick after a
  seek; GitHub Actions Node 20 deprecation warning.
- Stage 1 (asset validation + composition planning) COMPLETE and approved: assets moved in
  byte-identical (SHA-256 checked), plan in src/animation/layout.ts, 31 Playwright tests pass.
  Planning artifacts in review/stage-1/ (git-ignored).
  Approved: 1152×720 browser at (72, 216), minor canopy overlap accepted; perches P1–P3 only
  (P4 deferred); foreground blossoms stay optional; image optimisation deferred to final polish.
  Do not implement the final browser or swallow transformation until Stage 2 is requested.
- Official GSAP skills plugin (github.com/greensock/gsap-skills) was inspected at commit
  aed9cfd3277740755f6bfc1155c7aa645403b760 and approved. Installed (user scope, v1.0.0)
  at that commit; its 8 skills are discoverable. Inspect again first if its HEAD differs
  from that commit.

## Assets (approved; do not regenerate)
- `public/assets/landscape.jpg`: final environment, 2688×1512 (16:9 exact; logical = px ÷ 1.4).
  Preserve composition and colour grading. Supplied as Background.jpeg.
- `public/assets/foreground-blossoms.png`: optional foreground, genuine RGBA alpha, clean (no
  clean-up applied; original preserved). Use only if it adds depth without crowding the browser
  or competing with the tree. Supplied as Cherry Blossom.png.
- `reference/swallow-reference.jpg`: geometry reference only, never deployed. Left = silhouette
  and proportions, middle = dimensionality and paper shading, right = side profile and posture.
- The 3.0 MB JPEG and 4.1 MB PNG are masters; web-optimised derivatives deferred to final polish.

## Composition plan (logical 1920×1080; source of truth: src/animation/layout.ts)
- Light: low golden-hour sun off-frame LEFT (~15°), slight backlit haze; shadows fall
  right/down-right. Light browser glass, paper highlights and shadows from the left (not upper-right).
- Far ridges y ≈ 630–690; meadow crest (0,900)→(1920,760); trunk x 1580–1705, y 440–840;
  canopy x ≈ 860–1920, y 0–640.
- Browser (approved): 1152×720 at (72, 216), 60% width, 16:10, centre-left. It covers ~8% of the
  canopy (thin outer sprays only; accepted); trunk, main limbs and perches stay clear.
- Open sky: departure climb x 0–860, y 0–216; distant gap x 1240–1580, y 560–680 (flock banks
  here); far-right x 1710–1920, y 480–630.
- Perches (approved primaries; branch-top contact point, angle clockwise-positive, bird length,
  all facing left): P1 (1458, 374) +4° 84 px · P2 (1548, 465) −2° 80 px · P3 (1822, 457) −2° 72 px.
  P4 (1296, 242) is deferred (DEFERRED_PERCHES): not part of the choreography.
- Swallow: three moving parts: body with integrated forked tail, left wing, right wing; static facet
  polygons inside each, no per-crease animation, no origami simulation. Proportions (L = beak→tail):
  span 1.12 L, wing root 0.21 L, swept tips at 0.52 L, tail fork from 0.58 L. Set wing
  transform-origin at the shoulder explicitly.
- Paper colours (matte): dusty rose, butter yellow, sage green, powder blue, lavender, warm ivory.
  Mid tones alone contrast poorly with the bright sky (1.0–1.9:1): every bird needs lit + shadow
  facets, a thin warm-grey edge and a soft shadow. Avoid dusty rose on blossom-heavy perches.
- Target: premium cinematic 2.5D motion design, not photorealism.

## Stage 0 scope: infrastructure only
- Vite + React + TypeScript scaffolded in this folder with npm; preserve CLAUDE.md and any
  legitimate Claude config; inspect before overwriting anything. Commit package-lock.json.
- Runtime deps only: react, react-dom, gsap, @gsap/react. Dev deps: vite, typescript,
  React/Vite tooling, linting, type definitions, `@playwright/test@1.66.0`.
  No gsap-trial or unrelated packages.
- Structure (adapt only if needed; avoid abstraction): `.github/workflows/deploy.yml`,
  `public/assets/`, `src/animation/{timeline,constants}.ts`,
  `src/components/{Composition,DevelopmentControls}.tsx`, `src/styles/global.css`,
  `src/App.tsx`, `src/main.tsx`, `scripts/`, `tests/`, `renders/`, `README.md`.
- Composition: logical 1920 × 1080 coordinates, uniformly scaled to fit, no distortion,
  cropping or horizontal overflow (desktop and mobile); resizing never changes logical
  coordinates. Warm-ivory placeholder background, a minimal title and one small moving test
  element only. No final browser/environment design, no placeholder AI assets.
- Master timeline: autoplay + loop; pause, resume, restart, precise seek; clean up on
  unmount and Strict Mode remount (no duplicate instances).
- Modes via URL parameter: public (default; controls hidden), development (controls:
  play/pause, restart, scrubber, time, frame, phase; outside the composition), capture
  (paused at 0, no autoplay, no controls).
- Capture API `window.__LET_THEM_GO__` with typed declarations: `ready`, `duration`, `fps`,
  `seek(seconds)`, `seekFrame(frame)`, `play()`, `pause()`. Seeking must not depend on real
  elapsed time.
- Capture smoke test (Playwright, cached Chromium): viewport exactly 1920 × 1080, DPR 1,
  wait for assets and fonts, no controls in frames, identical decoded pixels on repeated
  captures of the same frame, backward seeking works, frame 0 matches the loop boundary.
  Encode a short H.264 test clip with FFmpeg; verify resolution, fps and frame count with
  FFprobe. Record exact commands and results. Do not render the full video.
- GitHub: `git init` here only. Check whether let-them-go already exists under the
  authenticated account; never overwrite an existing repo. Before publishing, confirm the
  repo holds only project-related, non-sensitive files. Vite `base` set for Pages; CI uses
  `npm ci`, type check, build, deploy. Verify the live site itself (loads, no missing assets
  or console errors); if blocked, report it rather than passing it.
- Run `npm audit` and report; never run `npm audit fix --force` automatically.
- Visual review: desktop, mobile, capture-mode screenshots and several test frames saved to
  a git-ignored review directory. Distinguish inspecting stills from watching video.
- Finish with the STAGE 0 COMPLETION REPORT (directory, repo URL, live URL, implemented,
  dependency versions, tests with PASS/FAIL/UNVERIFIED + evidence, visual verification,
  security findings, known issues, deviations, git commit, READY FOR REVIEW / BLOCKED).
  Never mark an unexecuted test as passed; never conceal failures. Stop after Stage 0.

## Location rules
- Run every implementation command from this folder (~/Desktop/let-them-go).
- Never modify, scaffold inside, or reuse node_modules from any other project
  (loose-threads, button-personalities, etc.).
- Do not inspect unrelated personal files or change global development tools.

## Toolchain (keep as is: no upgrades)
- Node.js v26.5.0 (Homebrew, Node 26 LTS line), npm 11.17.0, Git 2.54.0, GitHub CLI 2.101.0.
- FFmpeg / FFprobe 9.1 from Homebrew (/opt/homebrew/bin). Do not add ffmpeg-static.
- Pin `@playwright/test` to exactly `1.66.0` (no ^ or ~): it uses the cached Chromium
  build 1259, verified to launch headless with no download.

## Technical decisions
- Standard `gsap` npm package; plugins via `gsap/MorphSVGPlugin`, `gsap/MotionPathPlugin`,
  `gsap/Flip`, registered with `gsap.registerPlugin(...)`.
- `@gsap/react` (`useGSAP` with `scope`; `contextSafe` for animations created later) for
  lifecycle and cleanup.
- Use MorphSVG and MotionPath. Use Flip only if necessary.
- Keep Flip layout transformations separate from CSS 3D wing transformations (Flip does not
  support 3D transforms): put them on different elements.
- One deterministic master timeline drives both playback and export; all animations derive
  from it.
- Frame capture: pause the master timeline and `seek(frame / fps)` per frame, then
  screenshot. Disable lag smoothing during capture (`gsap.ticker.lagSmoothing(0)`).
- During capture, avoid independent animation clocks, unseeded randomness (use a seeded
  PRNG) and free-running CSS animations or transitions.
- Before implementing paper folds, review MDN `perspective`, the `perspective()` function
  and `transform-style`. `perspective()` (read 2026-12-21) goes in the transformed element's
  own `transform` (the `perspective` property goes on the parent; don't combine both on one
  element); values < 1px clamp to 1px, negative is invalid; content at z >= d disappears.
  Function ordering in the transform list is unconfirmed by MDN: check the spec. Remember:
  `preserve-3d` is flattened by opacity < 1,
  filter, clip-path, mask, isolation, mix-blend-mode, paint containment, and overflow other
  than visible/clip. SVG elements default to `transform-origin: 0 0`.
- Do not install Remotion, Three.js, physics engines or additional MCP servers.

## Privacy requirements
- No analytics, telemetry, tracking pixels or cookies.
- No unnecessary external API calls; no collection of visitor data.
- No access to users' real browser tabs. Every browser tab shown in the experience is a
  fictional, locally defined visual element.
- Prefer locally bundled assets over runtime CDN dependencies (including fonts).
- Never commit credentials, tokens, environment secrets or personal files.
- Git-ignore node_modules, local secrets, temporary screenshots, raw frame sequences and
  large video renders.
