# Plan 008: Give the PDF Compressor fine controls, a target size, and a responsive UI

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/features/pdf-compressor src/app/tools/pdf-compressor`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: none
- **Category**: direction (quality)
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

This is a tool where Xenkio already wins, and the plan keeps that lead. Benchmark on 2026-12-05 with the same 2.8 MB PDF (one page, one 3000×2000 JPEG, one line of real text): Xenkio low/medium/high shrank it by 51% / 91% / 97% in 1.1–1.4 s and kept the text selectable; flatten mode gave 98%. The competitor's "Optimize structure" mode saved 0% (it does not touch images), and its only strong mode ("Reduce to images", 98%) turns the page into a picture so the text can no longer be selected or searched. Xenkio's weak points, from the code: only three coarse presets, no target size ("make it under 2 MB", the common real need), and image work that runs on the main thread, which can freeze the page on large files.

## Current state

- `src/features/pdf-compressor/constants.ts` lines ~3–24: three levels. low: JPEG quality 0.82, max image side 3000 px, flatten scale 2. medium: 0.65, 2000, 1.5. high: 0.45, 1400, 1. Toggles: remove metadata (default on), flatten pages (default off).
- `src/features/pdf-compressor/lib/pdf-compressor-logic.ts` — re-encodes embedded JPEG image streams through `canvas.toBlob` using `pdf-lib`; rasterizes pages with `pdfjs-dist` only when flattening (canvas side cap 4096, ~line 9); raw streams are only deflated; JPX/JBIG2 images block flattening (~line 230); returns "No smaller version found" instead of a larger file (keep).
- `src/features/pdf-compressor/hooks/use-pdf-compressor.ts` — progress and cancel via `AbortController` (lines ~21–36). Keep both.
- Runs on the main thread (no worker). Heavy canvas work can freeze the UI.
- Benchmark file (reproduce in Step 1): a PDF built by hand with one `/DCTDecode` 3000×2000 JPEG at q0.95 stretched over a 600×400 pt page, plus `BT /F1 28 Tf ... (Benchmark PDF 2026) Tj ET`.
- Tests: vitest, node only, `src/**/*.test.ts`. Pattern: `src/data/tools.test.ts`.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test -- pdf-compressor` | pass |
| Build | `npm run build` | exit 0, no warnings |
| E2E | `npm run test:e2e -- pdf` | pass (needs Chromium) |

## Scope

**In scope**:
- `src/features/pdf-compressor/**`
- `src/app/tools/pdf-compressor/**` (copy and FAQ only)
- `scripts/qa/bench-pdf-compress.mjs` (create)

**Out of scope** (do NOT touch):
- `src/features/edit-pdf/` and other PDF tools.
- Re-encoding non-JPEG raster images (FlateDecode RGB, PNG predictors): larger gain, larger risk; separate plan.
- Ghostscript/qpdf-style wasm ports.

## Git workflow

- Branch: `feat/pdf-compressor-controls` from `master`.
- Conventional commits, e.g. `feat(pdf-compressor): fine controls and target size`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Benchmark script and baseline

Create `scripts/qa/bench-pdf-compress.mjs` (playwright-core, same style as `scripts/qa/e2e.mjs`): builds the benchmark PDF in the page, runs low/medium/high and flatten, and prints for each: output bytes, milliseconds, and whether the text "Benchmark PDF 2026" is still found by `pdf.js` `getTextContent()` on the output. Accept `--dir <folder>` for real PDFs the operator provides; for those also print the longest main-thread task (`PerformanceObserver` type `longtask`).

**Verify**: baseline (record in the PR description): medium within 5% of 229.8 KB, text found for low/medium/high, not found for flatten.

### Step 2: Fine controls

Keep the three presets as shortcuts. Add an "Advanced" disclosure with: JPEG quality slider 20–95 (default follows the chosen preset), and max image side (px) choices 1000 / 1400 / 2000 / 3000 / original. Picking a preset sets these values; editing them switches the preset label to "Custom". Put preset definitions and the "custom" resolution in one pure function in `constants.ts` or a new `lib/settings.ts`, with a unit test that each preset maps to the exact numbers above.

**Verify**: `npm test -- pdf-compressor` → pass; presets produce the same bytes as in Step 1 (±2%).

### Step 3: Target size

Add "Get under ___ MB" (off by default). When set, search the JPEG quality (binary search, at most 6 passes, floor 20) and, if needed, step the max side down through the choices above, stopping at the first result under the target. If nothing reaches it, keep the smallest result and say plainly "Smallest we could reach: X MB" (never claim success). Pure helper `planTargetSteps(targetBytes, run)` with a unit test using a fake `run` (monotonic sizes).

**Verify**: `npm test -- pdf-compressor` → pass, including the unreachable-target case; on the benchmark PDF a target of 150 KB lands at or under 150 KB with text still selectable.

### Step 4: Keep the page responsive

Make the image re-encoding yield to the browser between images (`await` a `scheduler.yield()` or `setTimeout(0)` wrapper) so the progress bar and cancel button stay live. Move the work into a Web Worker only if `OffscreenCanvas` encoding works for the JPEG path in the browsers this repo targets; otherwise keep yielding and note it in the PR.

**Verify**: on a real multi-page, image-heavy PDF (`--dir`), the longest main-thread task after the change is lower than before and under 200 ms; record both numbers in the PR. If it does not improve, say so.

### Step 5: Full gate

Run `npm run format:check && npm run lint && npm test && npm run build`. Update the page copy so it only states what the tool does now.

**Verify**: all exit 0, no warnings; manual: compress the benchmark PDF with a 150 KB target, then cancel a large file mid-run.

## Test plan

- Unit: preset-to-numbers mapping; `planTargetSteps` (reaches target, unreachable, call-count cap).
- Benchmark script is the acceptance check for sizes, text selectability, and long tasks.

## Done criteria

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] Baseline and after numbers in the PR description; text remains selectable for non-flatten runs
- [ ] Presets unchanged within ±2% in size
- [ ] Target size works and never reports success when it missed
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- Preset sizes change by more than 2% after Step 2.
- Text becomes unselectable in a non-flatten run.
- You need to modify another PDF tool to finish a step.

## Maintenance notes

- Output size depends on the document: PDFs without JPEG images (text, vector, or Flate-compressed images) barely shrink. The page already says photo-heavy PDFs shrink most; keep that honesty, do not promise ratios.
- Deferred: recompressing PNG/Flate raster images, which would help scans from some scanners.
- Reviewer: test one PDF with form fields and links; non-flatten mode must keep them.

## Outcome (2026-12-05)

Benchmark: `node scripts/qa/bench-pdf-compress.mjs [--dir <folder>] [--target <KB>]` (drives the built tool page; text check with pdfjs). Synthetic one-page PDF, 2808.6 KB:

| Run | Before | After | Text selectable |
|---|---|---|---|
| low | 1385.3 KB | 1385.3 KB | yes |
| medium | 222.9 KB | 222.9 KB | yes |
| high | 73.5 KB | 73.5 KB | yes |
| flatten (medium) | 43.8 KB | 43.8 KB | no |
| get under 150 KB | n/a | 143.2 KB (814 ms) | yes |

- Presets are byte-identical before and after (limit was ±2%); the baseline medium was 222.9 KB, 3% under the 229.8 KB figure in the plan.
- Longest main-thread task: 91–94 ms before, 96–109 ms after (run-to-run noise on one image). The per-image yield did not improve it on this file, so the freezing risk on large multi-page PDFs is not shown to be fixed. Needs `--dir` with real multi-page PDFs; a Web Worker move was not attempted.
- Done: presets plus Advanced (image quality 20–95, longest image side 1000/1400/2000/3000/original, "Custom" label, Reset to defaults), target size in MB (up to 6 passes, only steps the image size down when the lowest quality is still too big, says "Smallest we could reach" when it misses), yield between images.
- Not done: Cancel button visibility (plan 011), real-PDF long-task numbers, form-field/link check on a real file (non-flatten mode is unchanged code for those).
