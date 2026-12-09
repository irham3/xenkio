# Plan 011: One simple flow for every tool, applied first to the two compressors

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/features/image-compressor src/features/pdf-compressor src/components/tools`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition. Plans 007 and 008 change these folders; run this plan **after** them and expect the drift.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW
- **Depends on**: plans/007-image-compressor-better-than-canvas.md, plans/008-pdf-compressor-fine-controls-and-target.md
- **Category**: direction (UX)
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

Visitors should never wonder what to press next. Measured on 2026-12-05 in the Image Compressor at a 375 px phone width: after choosing a file nothing happens; the card shows a small "Compress" pill and a remove ×, the settings (Quality, Max width/height) sit below the fold, and a second button "Compress all images" sits below them. So there are two compress buttons for one file, and the settings that affect the result are not visible when you decide to press either. The compression itself took 104–256 ms for a 2.8 MB photo, so the page could simply do it and show the result. The competitor's compressor does exactly that (settings and result visible together, plus a before/after slider). The same "choose, press, wait, hunt for the download" shape likely repeats across tools; this plan sets one standard and applies it to two tools where it is clearly measurable.

## Current state

- `src/features/image-compressor/components/image-compressor.tsx` — per-image "Compress" button, a "Compression settings" card (Quality slider, Max width/height slider) below the list, a "Compress all images" button, and "Download all (ZIP)" after compression. (Plan 007 adds output format, target size, and a before/after slider here.)
- `src/features/pdf-compressor/` — settings (level low/medium/high, Remove metadata, Flatten pages) are shown on the page, then a "Compress PDF" button; result shows "Saved N%" and "Download compressed PDF" (Plan 008 adds advanced controls).
- Tool pages share `src/components/tools/tool-shell.tsx` (header, breadcrumb, related tools) and `src/components/ui/*` primitives (`Button`, `Slider`, `Progress`, `Alert`, `Switch`, `Select`). Reuse them; do not add a UI library.
- Design rules for this repo: plain labels, no emoji or sparkle icons, no gradient text, no glow; type is Gabarito (text) and JetBrains Mono (data only).
- Measurements behind this plan: Image Compressor 104 ms (quality 0.75, no resize) and 256 ms (defaults) for a 2829 KB JPEG; PDF Compressor 1.1–1.4 s for a 2.8 MB PDF.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test` | pass |
| Build | `npm run build` | exit 0, no warnings |
| E2E | `npm run test:e2e -- image` | pass (needs Chromium) |

## Scope

**In scope**:
- `docs/tool-ux-standard.md` (create; one page)
- `src/features/image-compressor/**`
- `src/features/pdf-compressor/**`
- `src/components/tools/` (only if a shared "result bar" component is genuinely reused by both)

**Out of scope** (do NOT touch):
- Every other tool. After this plan, a separate audit applies the standard one tool at a time.
- `tool-shell.tsx` layout.

## Git workflow

- Branch: `feat/tool-flow-standard` from `master`.
- Conventional commits, e.g. `feat(image-compressor): compress as soon as a file is chosen`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Write the standard (`docs/tool-ux-standard.md`, at most one page)

Rules, each testable by looking at the page:
1. **Choose → result in one step** when the work takes under about 1 s on a typical photo or small document: run automatically with the defaults, show the result, no "Compress/Convert" button for the first run.
2. **Settings visible beside or above the result**, never only below the fold on a phone; changing a setting re-runs automatically (debounced) when the work is fast, or shows an "Apply" button only when it is slow.
3. **One primary action**: Download. Secondary actions (Add more, Remove, Reset) are visually quieter.
4. **Show what changed**: before and after size, and a visual before/after where the output is an image.
5. **Safe defaults and "Reset to defaults"** whenever there are 3 or more settings.
6. **Slow work (over ~2 s)**: progress bar, a Cancel button, and the page stays responsive.
7. **Errors say what to do** ("This file is encrypted: remove the password first"), not "Something went wrong".
8. **Keyboard and phone**: every control reachable by Tab with a visible focus ring; touch targets at least 44 px.

**Verify**: the file exists and is under 80 lines.

### Step 2: Apply rules 1–5 to the Image Compressor

Run compression automatically after a file is chosen (queue as in Plan 007: at most 2 at once), show the result in the card (sizes, percent, before/after slider from Plan 007), put Quality / Max size / Output controls above or beside the card, re-run on change with a 300 ms debounce, and replace the two compress buttons with one primary "Download" (single file) or "Download all (ZIP)" (several). Keep "Add more images" and the remove action. Add "Reset to defaults".

**Verify**: `npm run typecheck && npm run lint` → exit 0. Manual at 375 px and 1280 px: choose a photo; the result appears without pressing anything; the Quality slider is visible without scrolling past the result; moving it updates the size within about a second.

### Step 3: Apply the standard to the PDF Compressor

Keep the button (the work takes 1–2 s and text-selectability depends on the settings), but: show the estimated outcome after the first run, keep the settings visible next to the result so a second run needs no scrolling, add Cancel visibility during the run (it exists in the hook; make it obvious), add "Reset to defaults", and make the error for encrypted or broken PDFs say what to do.

**Verify**: `npm run typecheck && npm run lint` → exit 0; manual: run, change the level, run again without scrolling.

### Step 4: Audit table for the other tools (no code changes)

For these tools, add a table at the end of `docs/tool-ux-standard.md`: Background Remover, Image Converter, Image Resizer, Video Compressor, Speech to Text, Edit PDF, PDF to Word, Merge PDF, Split PDF, JSON Formatter. For each, one row: which of rules 1–8 it breaks, with what you observed in the running app (not guesses). This becomes the backlog.

**Verify**: the table has 10 rows, each with observed evidence or "meets the standard".

### Step 5: Full gate

Run `npm run format:check && npm test && npm run build && npm run test:e2e -- image`.

**Verify**: all exit 0 with no warnings.

## Test plan

- Unit: any new pure helper (for example the debounce-and-rerun decision) gets a node test.
- E2E: extend the existing image flow in `scripts/qa/e2e/` (if present) with one case: choose a file → result appears with no click. Do not add more.

## Done criteria

- [ ] `docs/tool-ux-standard.md` exists with rules and the 10-row audit table
- [ ] Image Compressor: result without pressing a button; one primary download action; settings visible with the result at 375 px
- [ ] PDF Compressor: settings next to the result, Cancel visible, reset available
- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- Auto-compress causes visible lag on a 12 MP photo on a phone-size viewport (then keep a manual first run and report the timing).
- Plans 007/008 are not merged; do not start.
- You are about to restyle shared UI primitives.

## Maintenance notes

- The standard is a checklist, not a design system; if a rule does not fit a tool (for example Edit PDF, which is an editor), record the exception in the audit table instead of bending the tool.
- Reviewer: test on a real phone-size window and with keyboard only.
