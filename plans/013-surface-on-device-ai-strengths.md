# Plan 013: Show the tools competitors lack, with honest first-use download sizes

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 1ac2b20..HEAD -- src/components/home src/features/speech-to-text/constants.ts src/data/tools.ts`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: plans/003-home-proof-and-honest-headings.md (same files; do 003 first)
- **Category**: direction (positioning, UX)
- **Planned at**: commit `1ac2b20`, 2026-12-05

## Why this matters

Competitor catalogs (Jellykit, Backbencher) are big, but their "remove background" only handles plain or green-screen backgrounds, and neither slug list has speech to text, text to speech, PDF to Word, Markdown conversion from documents, or face anonymizing. Xenkio has these and runs them on the visitor's device. That is the part worth showing. Today the homepage does not say it, and the heaviest feature hides a surprise: Speech to Text defaults to Whisper small, a 250 MB download on CPU and 590 MB with WebGPU, before the first word is transcribed. A visitor who expects a quick tool and gets a 590 MB download will leave. Honest sizes next to the feature build trust; a smaller default makes the first use fast.

What is not proven here: result quality against paid services (remove.bg, Otter, Adobe) was not measured, and demand for these features is a hypothesis. This plan therefore describes what each tool does and what it downloads. It does not claim "better than X".

## Current state

- `src/features/speech-to-text/constants.ts` lines ~24–42: `DEFAULT_LANGUAGE = 'id-ID'`; two models: `fast` (`onnx-community/whisper-base`, "about 80 MB, misses more words") and `accurate` (`onnx-community/whisper-small`, "250 to 600 MB, recommended"); `DEFAULT_WHISPER_MODEL: WhisperModelId = 'accurate'`.
- `src/features/background-remover/constants.ts`: Standard model 44–88 MB, High detail 123 MB (WebGPU only).
- Homepage sections: `src/components/home/hero-section.tsx`, `most-used.tsx`, `shelves.tsx`; page composed in `src/app/(marketing)/page.tsx`.
- Verified in code: the only OCR is in `src/features/pdf-to-word/utils/ocr.ts` (tesseract.js) and Edit PDF; no standalone image OCR, no redaction, upscale or object-removal tool.
- Design rules: plain labels, no emoji or sparkle icons, no gradient text, no glow; type is Gabarito + JetBrains Mono (data only).

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test` | pass |
| Build | `npm run build` | exit 0, no warnings |

## Scope

**In scope**:
- `src/components/home/on-device-tools.tsx` (create) and its placement in `src/app/(marketing)/page.tsx`
- `src/features/speech-to-text/constants.ts` and the model picker copy (only the default and the labels)
- `src/data/tools.ts` descriptions of the listed tools, only if a description misstates the download or the capability

**Out of scope** (do NOT touch):
- Model files, revisions, worker code, or the offline pack.
- Any claim of accuracy ("99%", "better than ...") that was not measured.

## Git workflow

- Branch: `feat/on-device-strengths` from `master`.
- Conventional commits, e.g. `feat(home): show the on-device tools with their download sizes`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Operator decision on the Speech to Text default (STOP until recorded)

Ask the operator: keep `accurate` (whisper-small) as the default, or default to `fast` (whisper-base, about 80 MB) with "Better accuracy, 250 MB" as an opt-in? Recommend `fast` as the default only if the operator has no transcripts showing base is too weak for Indonesian; otherwise keep. Do not decide. Record the answer under "Decision" at the bottom of this file.

**Verify**: "Decision" section exists with the date.

### Step 2: Apply the decision

If the operator chose `fast`: change `DEFAULT_WHISPER_MODEL`, and make the picker text say the size of both models and that the choice is downloaded once. If `accurate`: keep the default but make the first-use note say "First use downloads about 250 MB (590 MB with WebGPU)" next to the Start button, not only in the picker.

**Verify**: `npm run typecheck && npm run lint` → exit 0; manual: open Speech to Text, the download size is visible before pressing Start.

### Step 3: Homepage block "Runs on your device"

Create `src/components/home/on-device-tools.tsx`: a plain list of 5 rows, each `Tool name` / one sentence of what it does / `First use downloads about N MB, then works offline` (Background Remover 44–88 MB; Speech to Text per Step 2; Edit PDF text and OCR: read the real OCR language-data size from `src/lib/offline-pack.ts` `PACK_ITEMS`; PDF to Word; Doc to Markdown). Only list a tool if you verified its slug in `src/data/tools.ts` and the sizes in the code; skip any you cannot verify. Link each row to its tool. Place it after the starter tools section on the homepage. Use existing `Card`/`Badge` styles; no icons beyond the registry's tool icons.

**Verify**: `npm run typecheck && npm run lint` → exit 0; every link resolves in `npm run build` output.

### Step 4: Full gate

Run `npm run format:check && npm test && npm run build`.

**Verify**: all exit 0, no warnings; manual at 375 px and 1280 px: the block reads as facts, not slogans.

## Test plan

- No new unit test (copy and layout only). The registry test `src/data/tools.test.ts` must still pass.

## Done criteria

- [ ] "Decision" recorded; Speech to Text shows its download size before Start
- [ ] Homepage block lists only verified tools with sizes taken from the code
- [ ] No accuracy claim anywhere in the new copy
- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- A size or capability in the copy cannot be confirmed from the code or running app: omit that row and report.
- Changing the default model would require touching worker code.

## Maintenance notes

- Sizes change when models change; read them from the constants where possible instead of retyping.
- Before adding "better than paid tools" copy, run a side-by-side on the operator's own samples and keep the files as evidence.
- Reviewer: open the page on a throttled connection; the block must not shift layout.

## Decision (recorded 2026-12-05, operator)

Step 1: default Speech to Text to `fast` (Whisper base, about 80 MB). `accurate` (Whisper small, 250 MB, 590 MB with WebGPU) stays as a manual choice with its size written. Plan 003 was done first, as the dependency asks. Known trade-off, from the code's own comment: base misses more words in Indonesian, the default language. Visitors who already picked a model keep it (stored in `xenkio-stt-model`).

## Outcome (2026-12-05)

- Step 1 decision: `fast` default (see above). Step 2: `DEFAULT_WHISPER_MODEL = 'fast'`; both models show their size in the picker before Start (checked in the running app: Fast is selected, Accurate says 250 MB / 590 MB with WebGPU). The offline pack's `whisper` item prefetches the default, so the pack now saves the 80 MB model, not the 250 MB one; people who want Accurate offline must choose it once online.
- Step 3: `OnDeviceTools` block after "Start here" with 5 rows: Remove Background (size read from `BG_MODELS`), Speech to Text (80 MB / 250 MB, typed by hand with a pointer to the constants), Edit PDF, PDF to Word, Face Anonymizer. Deviation: the code records no download sizes for OCR data, the Python engine or the face model, so those rows say "downloads once on first use" instead of a number (the plan says to omit unverified sizes). Document to Markdown was left out for the same reason. No accuracy claims.
- Checked at 375 px: no horizontal overflow; proof line sits under the search box without touching the clouds or paper.
- Not measured: the real byte sizes of OCR data, the face model and the Python runtime; measure them (network panel) to put numbers in those rows.
