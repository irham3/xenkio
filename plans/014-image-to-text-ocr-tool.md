# Plan 014: Add a standalone "Image to Text (OCR)" tool using the OCR already in the repo

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 1ac2b20..HEAD -- src/features/pdf-to-word/utils/ocr.ts src/data/tools.ts src/lib/offline-pack.ts`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: MED (new tool; accuracy not yet measured)
- **Depends on**: none (plan 010 should add search keywords for it afterwards)
- **Category**: direction (feature)
- **Planned at**: commit `1ac2b20`, 2026-12-05

## Why this matters

"Get the text out of a screenshot, photo or scanned page" is a common need, and people search for it by that phrase. Xenkio already ships tesseract.js inside PDF to Word and Edit PDF, but a visitor holding a JPG or PNG has no tool that says "image to text". The engine and the language data are already cached by the offline pack, so the cost is a small UI. Accuracy has not been measured here; OCR quality varies by photo, and the page must say so.

## Current state

- `src/features/pdf-to-word/utils/ocr.ts`: imports `Worker` type from `tesseract.js`; exports `OCRLine` (text, x0, top, x1, bottom, size, base), `ScanResult`, `recognisePage(page: PDFPageProxy, worker, rotation)` which renders a pdf.js page to a canvas (max 16 M pixels, scale up to 2.5) and recognises it. It works on PDF pages, not on images; the image path needs a canvas from an `ImageBitmap` instead. Language default elsewhere is Indonesian + English.
- Tool structure to copy: any small tool, e.g. `src/app/tools/base64-encoder/{page,client}.tsx` and `src/features/<tool>/`; registry entry in `src/data/tools.ts` (`ToolData`: id, title, description, icon, href, categoryId, slug); registry test `src/data/tools.test.ts` asserts a route folder per tool and unique slugs.
- `src/lib/offline-pack.ts` `PACK_ITEMS` lists cached model/data items; the OCR data is already there for the PDF tools. Reuse its URLs.
- The tool count "134 tools" appears in copy and metadata; adding a tool changes it.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test` | pass |
| Build | `npm run build` | exit 0, no warnings |
| Offline QA | `npm run qa:offline` | exit 0 |

## Scope

**In scope**:
- `src/features/image-to-text/**` (create)
- `src/app/tools/image-to-text/{page,client}.tsx` (create)
- `src/data/tools.ts` (one entry) and every place the literal tool count is written (find with `grep -rn "134" src docs README.md public/llms.txt`)
- `src/app/sitemap.ts` only if it does not read from `TOOLS`

**Out of scope** (do NOT touch):
- `pdf-to-word` and `edit-pdf` behavior. Share code by importing from `ocr.ts` only if the function you need already exists; otherwise write the small image path in the new feature folder rather than editing the PDF tools.
- Handwriting, table layout, or translation.

## Git workflow

- Branch: `feat/image-to-text` from `master`.
- Conventional commits, e.g. `feat(image-to-text): add image OCR tool`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 0: Measure first (STOP gate)

Take 5 images the operator provides (a clean screenshot, a phone photo of a printed page, a photo at an angle, an Indonesian text sample, a low-light photo). Run the existing OCR path on them (for example by putting each into a one-page PDF and using Edit PDF's OCR) and report, per image, whether the output is usable (copy-pasteable with few fixes), in plain words. If most are unusable, STOP and report: do not ship a tool that disappoints.

**Verify**: a short table of 5 rows exists in the PR description.

### Step 1: Pure helper and test

Create `src/features/image-to-text/lib/join-lines.ts`: `joinLines(lines: OCRLine[]): string` that orders lines top to bottom, left to right, and inserts a blank line when the vertical gap exceeds 1.5 times the median line height. Add `join-lines.test.ts` with three cases (single column, blank-line paragraph break, empty input).

**Verify**: `npm test -- image-to-text` → pass.

### Step 2: Tool UI

One drop zone for PNG/JPG/WebP (also paste from clipboard). Language choice with Indonesian + English preselected, plus English only. After the file is chosen, run OCR automatically with a progress bar and a Cancel button; show the text in a read-only box beside the image, with "Copy text" as the primary action and "Download .txt" secondary. Say before the first run: "First use downloads the OCR language data (N MB), then it works offline." Read N from the offline pack item. State plainly that results depend on image quality. Nothing is uploaded; keep the tool inside the existing `ToolShell`.

**Verify**: `npm run typecheck && npm run lint` → exit 0; manual: the clean screenshot from Step 0 gives readable text and Copy works.

### Step 3: Register and count

Add the registry entry (category: images or documents, whichever the existing OCR-adjacent tools use), add the tool page metadata and JSON-LD like the sibling tools, update the tool count wherever it is written, and list the OCR assets under the tool in `src/lib/offline-pack.ts` only if a new asset is needed (it should not be).

**Verify**: `npm test` → pass (registry test); `grep -rn "134" src public docs README.md` shows no stale count.

### Step 4: Full gate

Run `npm run format:check && npm test && npm run build && npm run qa:offline`.

**Verify**: all exit 0, no warnings; the new route appears in `out/sitemap.xml`.

## Test plan

- Unit: `joinLines` (three cases).
- Manual: the five Step 0 images; one cancel mid-run.
- No e2e.

## Done criteria

- [ ] Step 0 table recorded, and the operator agreed accuracy is good enough to ship
- [ ] Tool works on PNG/JPG/WebP, auto-runs, cancels, copies, downloads
- [ ] Tool count updated everywhere; registry test passes
- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run qa:offline` exit 0 with no warnings
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- Step 0 shows most real photos are unusable.
- You would need to edit `pdf-to-word` or `edit-pdf` code to share the OCR path.
- A new OCR asset (not already in the offline pack) is needed.

## Maintenance notes

- Add search keywords ("ocr", "screenshot to text", "ekstrak teks") through plan 010 once it lands.
- Do not advertise accuracy numbers; show a sample instead.
- Deferred: per-word confidence highlighting, rotate/deskew helpers, more languages.
