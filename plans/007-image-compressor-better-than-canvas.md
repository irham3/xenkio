# Plan 007: Make the Image Compressor measurably smaller, more adjustable and easier to judge

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/features/image-compressor src/app/tools/image-compressor src/lib/offline-pack.ts package.json`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: MED (new wasm dependency; must keep offline mode working)
- **Depends on**: none
- **Category**: direction (quality)
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

A same-input benchmark on 2026-12-05 showed Xenkio's Image Compressor and the competitor's (Jellykit) produce the **same file size**: a 3000×2000 JPEG of 2.76 MB became 907.81 KB in Xenkio and 908 KB in Jellykit at quality 75 without resizing. Both use the browser's built-in canvas encoder, so Xenkio has no algorithmic edge on its most-used image tool. What Jellykit adds on top: output format choice (JPEG/WebP/AVIF), size presets, and a before/after slider. Xenkio has no format choice, no before/after view, and no target size (a code comment says it was left out on purpose). To be better and not merely equal, Xenkio needs a stronger encoder, more adjustable output, and a way to see what the compression did.

## Current state

- `src/features/image-compressor/components/image-compressor.tsx` — the whole tool. Facts as of `99f1b55`:
  - Library: `browser-image-compression` ^2.0.2 (`package.json:59`), `useWebWorker: true`, self-hosted `libURL` (do not regress this: no CDN).
  - Quality slider 0.1–1, default 0.8 (~line 26, 316). Max width/height slider 500–3840, default 1920 (~line 27, 338). Accepts only jpg, png, webp (~line 52). Output keeps the input type (`fileType: image.originalFile.type`).
  - `Promise.all` over every image (~line 100): all images start at once, which can exhaust memory on big batches.
  - Fallback keeps the original when the output is larger (~line 86): keep this behavior.
  - Result UI shows only sizes and a percentage. No before/after view, no progress bar, no cancel.
  - Comment at the `options` object: `No maxSizeMB: a size cap would silently override the chosen quality.` Respect the reason: a target-size mode must be explicit and separate from the quality slider.
- Benchmark baseline to beat (synthetic image, reproduce with Step 1): input 2829 KB JPEG q95, 3000×2000; Xenkio at quality 0.75 and max side 3840: **907.81 KB**, about 100 ms; at defaults (0.8, 1920): 366.28 KB because the default downsizes to 1920 px.
- Offline: every wasm engine or model must be listed in `src/lib/offline-pack.ts` `PACK_ITEMS` (see the existing `video-engine` item for the shape) and must work with the network off (`npm run qa:offline`).
- Tests: vitest, node only, `src/**/*.test.ts`. Keep logic pure so it can be tested; the encoder wrappers are verified by the benchmark gate, not unit tests.
- Repo rules: no runtime CDN, self-host assets; no new dependency unless it replaces something larger or enables a measured gain (this plan's gain is measured in Step 2).

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test -- image-compressor` | pass |
| Build | `npm run build` | exit 0, no warnings |
| Offline QA | `npm run qa:offline` | exit 0 |
| E2E | `npm run test:e2e -- image` | pass (needs Chromium) |

## Scope

**In scope**:
- `src/features/image-compressor/**`
- `src/app/tools/image-compressor/**` (copy and FAQ text only)
- `src/lib/offline-pack.ts` (add one item)
- `package.json`, `package-lock.json` (only the encoder dependency from Step 2)
- `scripts/qa/e2e/` (one small flow, optional)

**Out of scope** (do NOT touch):
- `src/features/image-converter/`, `src/features/image-resizer/`, other tools that might share ideas; separate plans.
- Any analytics code.

## Git workflow

- Branch: `feat/image-compressor-quality` from `master`.
- Conventional commits, one per step group, e.g. `feat(image-compressor): choose output format and target size`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Build the benchmark and record the baseline

Create `scripts/qa/bench-image-compress.mjs` (uses `playwright-core` like `scripts/qa/e2e.mjs`) that: opens `/tools/image-compressor` from the local build, generates the synthetic 3000×2000 image from the snippet below, and reports for each setting: output bytes, milliseconds, and PSNR versus the original (compare at the output's dimensions; skip PSNR if the output was downscaled). Also accept `--dir <folder>` to run on real photos the operator provides.

Synthetic image generator (deterministic): linear gradient `#2a5d8f → #d9a066 → #3b2a4a`; 260 translucent ellipses from an LCG with seed 12345 (`s = (s*1664525+1013904223)>>>0`); ±14 luminance noise per pixel from the same LCG; white text "Benchmark 2026"; exported as JPEG q0.95.

Record the baseline table in the plan's PR description (not in code): bytes, ms, PSNR for quality 0.6 / 0.75 / 0.9 with max side 3840.

**Verify**: the script prints a table and the 0.75 row is within 2% of 907.81 KB.

### Step 2: Choose the encoder by measurement

Evaluate a stronger encoder: MozJPEG for JPEG and a WebP encoder, both as wasm. Candidates: the `@jsquash/jpeg` and `@jsquash/webp` packages. Before installing, run `npm view <pkg> license version` and confirm the license is compatible with AGPL-3.0 and that the package ships its `.wasm` files so they can be self-hosted. Install only what you test.

Run the Step 1 benchmark with the candidate at the quality that gives **the same PSNR (±0.2 dB) as the canvas result**. Record bytes.

**Decision gate**: adopt the new encoder only if it is **at least 10% smaller than canvas at equal PSNR** on the synthetic image AND on the operator's real photos (`--dir`). If it is not, REMOVE the dependency, skip Step 3, and continue with Steps 4–6 only. Write the measured numbers in the PR description either way.

**Verify**: a table with canvas vs candidate bytes at equal PSNR exists; the gate decision is stated.

### Step 3: Wire the encoder (only if the gate passed)

Use the new encoder inside a worker so the main thread is not blocked. Fall back to the current canvas path when wasm fails to load. Self-host the wasm (no CDN). Add a `PACK_ITEMS` entry in `src/lib/offline-pack.ts` (id `image-encoder`, `tools: 'Image Compressor'`).

**Verify**: `npm run typecheck && npm run lint` → exit 0; `npm run build && npm run qa:offline` → exit 0 with the network off.

### Step 4: Output format and target size

Add an "Output" control: `Same as input` (default), `JPEG`, `WebP`, and `AVIF` only if the browser can encode it (check with a tiny canvas `toBlob('image/avif')` and hide the option if unsupported). Add an optional "Target size" input (KB) in an "Advanced" disclosure: when set, search quality (binary search, at most 7 encodes) for the highest quality under the target; if even the lowest allowed quality (10%) is over the target, show that plainly and keep the lowest result. Target size is off by default, and the quality slider is disabled while it is on (so the earlier "size cap overrides quality" problem cannot happen silently). Put the search in a pure function `findQualityForTarget(encode, targetBytes)` with a unit test using a fake monotonic `encode`.

**Verify**: `npm test -- image-compressor` → pass, including the monotonic search test and the "unreachable target" case.

### Step 5: Before/after view and concurrency

Add a before/after comparison slider on the result card (the background remover has one to reuse: `src/features/background-remover/components/compare-slider.tsx`; import or move it, do not duplicate). Replace `Promise.all` over all images with a small pool of at most 2 concurrent jobs, and show a progress count (`2 / 5 compressed` already exists; keep it).

**Verify**: `npm run typecheck && npm run lint` → exit 0.

### Step 6: Full gate

Run `npm run format:check && npm test && npm run build && npm run qa:offline`. Update the page FAQ text in `src/app/tools/image-compressor/` so it states only what is now true.

**Verify**: all exit 0 with no warnings; manual: compress a 3000×2000 image to WebP, then with target size 300 KB; the comparison slider works; a 5-image batch never runs more than 2 at a time (DevTools Performance or a console counter during development).

## Test plan

- `findQualityForTarget`: monotonic fake encoder; reaches target; returns the lowest quality result when unreachable; never calls `encode` more than 7 times.
- Benchmark script (Step 1) is the acceptance test for the encoder; it is not part of `npm test`.

## Done criteria

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] `npm run qa:offline` exits 0
- [ ] PR description contains the baseline table and the encoder decision (adopted with ≥10% gain at equal PSNR, or rejected with the numbers)
- [ ] Output format and target size controls work; before/after slider present
- [ ] No more than 2 concurrent compress jobs
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- The candidate package's license conflicts with AGPL-3.0, or it cannot be self-hosted.
- The encoder gate fails twice with different candidates: stop, report the numbers, and ship Steps 4–6 only.
- `qa:offline` fails after Step 3 and a fix is not obvious.
- You need to touch `image-converter` or `image-resizer` code.

## Maintenance notes

- The gain claim ("smaller at the same quality") belongs on the page only after the benchmark passes; keep the numbers in the PR so the claim can be re-checked when the encoder is upgraded.
- PNG: quality does nothing for PNG today and canvas PNG is lossless. A palette-quantizing PNG encoder is a separate, measurable win; deferred.
- Reviewer: run the benchmark yourself on 3–5 real photos before approving the encoder swap; synthetic noise images flatter some encoders.

## Outcome (2026-12-05)

- Step 1 done: `scripts/qa/bench-image-compress.mjs`. Baseline on the synthetic photo (canvas encoder, max side 3840): q0.6 568.4 KB / 30.36 dB; q0.75 904.1 KB / 31.32 dB (the UI measured 907.81 KB, within 0.5%); q0.9 2079.6 KB / 34.83 dB.
- Step 2 measured, gate NOT decided. Candidates `@jsquash/jpeg` (MozJPEG) and `@jsquash/webp`, both Apache-2.0 and shipping their own `.wasm` (self-hostable); tested in a scratch folder, not installed in the repo. At equal PSNR (±0.2 dB) versus canvas JPEG on the synthetic photo: MozJPEG 26.7% / 18.9% / 0.4% smaller at q0.6 / 0.75 / 0.9 (but 10–50x slower: 307–1244 ms against 21–37 ms); WebP 26.8% / 32.9% / 45.1% smaller. The gate also needs the operator's real photos (`--dir`), and a synthetic noisy image can flatter encoders, so no encoder was adopted. Chrome's built-in WebP encoder is libwebp, so the WebP gain is already available through the new Output format control without a wasm dependency.
- Steps 4–6 done: output format (same / JPEG / WebP / AVIF when the browser can encode it), target size under Advanced (`findQualityForTarget`, at most 7 encodes, says "Smallest we could reach" when it misses), before/after Compare slider (reuses the background remover's `CompareSlider`), batch pool of 2 (`runPool`). Browser check: 5 images, target 300 KB, WebP: all 5 between 274 and 281 KB, peak 2 concurrent jobs; a 5 KB target showed "Smallest we could reach: ~19 KB".
- To finish Step 3: run `node scripts/qa/bench-image-compress.mjs --dir <folder of 3-5 real photos>`, repeat the equal-PSNR comparison, adopt MozJPEG only at 10% or more on both.
