# Plan 005: Put "edit existing text" and OCR into the Edit PDF title, description and schema

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/app/tools/edit-pdf src/data/tools.ts`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: direction
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

The Edit PDF tool can change text that is already on a page and can find text inside pictures and scans ("Find text in pictures", OCR, Indonesian + English and 9 more languages). In a test on 2026-12-05 the closest competitor's PDF editor could edit existing text the same way (cover and redraw) but showed no OCR option. OCR is therefore the real difference, and neither the page title, meta description, nor structured data mentions it. Searchers and AI assistants cannot see it.

## Current state

- `src/app/tools/edit-pdf/page.tsx` — metadata and JSON-LD. Current values:

```ts
export const metadata: Metadata = {
    title: 'Edit PDF | Free Online PDF Editor',
    description:
        'Edit a PDF in your browser: change or add text, images, highlights and drawings, then add, remove, rotate, reorder or merge pages. Nothing is uploaded.',
    keywords: ['edit pdf', 'pdf editor', 'add text to pdf', 'highlight pdf', 'reorder pdf pages', 'free online pdf editor'],
};
```

  The JSON-LD `featureList` (same file) already contains `'Edit existing text'` and `'Erase the original text'` but not OCR. Its `description` is `'Edit text, draw, highlight, and rotate or rearrange the pages of a PDF in your browser.'`
- `src/data/tools.ts` lines 89–97 — registry entry used for the tool header text and cards:

```ts
title: 'Edit PDF',
description: 'Add or edit text, draw, highlight, and rotate, reorder or delete pages of a PDF.',
```

- Root layout adds `| Xenkio` to every title (`src/app/layout.tsx:21`, `template: '%s | Xenkio'`). Do not add the brand to the title yourself.
- The page body (same `page.tsx`, section "What it can and cannot change") already explains that a changed line is drawn over the old one and that "Erase the original" flattens pages to pictures. It must stay accurate and must not be contradicted by the new wording.
- The OCR button exists: `grep -n "Find text in pictures" -r src/features/edit-pdf` must match (Step 1 checks this).
- Copy rules for this repo: plain words; no "seamless", "unlock", "powerful", no claims of accuracy or speed that were not measured.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test -- tools` | registry tests pass |
| Build | `npm run build` | exit 0, no warnings |

## Scope

**In scope**:
- `src/app/tools/edit-pdf/page.tsx`
- `src/data/tools.ts` (only the `edit-pdf` entry's `description`)

**Out of scope** (do NOT touch):
- Anything under `src/features/edit-pdf/` — behavior is not changing.
- The "What it can and cannot change" section text.
- Other tools' metadata.

## Git workflow

- Branch: `feat/edit-pdf-ocr-metadata` from `master`.
- Conventional commit, e.g. `feat(edit-pdf): mention OCR and existing-text editing in title and description`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Confirm the claims

Run `grep -rn "Find text in pictures" src/features/edit-pdf | head -3` and `grep -n "Edit existing text" src/features/edit-pdf/components/*.tsx | head -3`.

**Verify**: both print at least one match. If either prints nothing, STOP: the feature is not in this checkout.

### Step 2: Update the page metadata

In `src/app/tools/edit-pdf/page.tsx` set:
- `title`: `'Edit PDF Text Online Free, Scans Too (OCR)'`
- `description`: `'Change text already in a PDF, even text inside scans with OCR. Add text, images and highlights, rotate or reorder pages. Nothing is uploaded.'` (must stay at or under 160 characters; check with `node -e "console.log('<paste>'.length)"`)
- `keywords`: keep the current six and add `'edit pdf text'`, `'ocr pdf'`, `'edit scanned pdf'`.

**Verify**: `npm run typecheck` → exit 0; the description length command prints a number ≤ 160.

### Step 3: Update the structured data

In the same file's `jsonLd`: change `description` to `'Edit text that is already in a PDF, including text inside scans found with OCR. Draw, highlight, and rotate or rearrange pages in your browser.'` and add `'Find text in pictures (OCR)'` to `featureList` right after `'Edit existing text'`.

**Verify**: `npm run typecheck` → exit 0.

### Step 4: Update the registry description

In `src/data/tools.ts`, for the `edit-pdf` entry only, set `description` to `'Edit text already in a PDF, scans too with OCR. Draw, highlight, and rotate, reorder or delete pages.'` (about 100 characters, so it fits the two-line clamp on home cards).

**Verify**: `npm test -- tools` → pass; `grep -n "Edit text already in a PDF" src/data/tools.ts` → one match.

### Step 5: Full gate and one real check

Run `npm run lint && npm run format:check && npm run build`.

**Verify**: all exit 0 with no warnings. Then `npm run dev`, open `/tools/edit-pdf`, view source, and confirm the `<title>` reads `Edit PDF Text Online Free, Scans Too (OCR) | Xenkio` and the header paragraph shows the new description. Finally, the reviewer (not the executor) should run "Find text in pictures" on one real scanned PDF; if OCR does not find usable text there, the wording "Scans Too" must be softened before shipping.

## Test plan

No new test. The existing `src/data/tools.test.ts` covers registry integrity and must still pass. Copy and metadata are verified by the build and the view-source check.

## Done criteria

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] `grep -n "OCR" src/app/tools/edit-pdf/page.tsx` shows the title, description, and `featureList` entries
- [ ] Meta description is ≤ 160 characters
- [ ] Only the two in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- Step 1 finds no OCR button in the feature code.
- The build warns about metadata length or duplicate titles.
- You think a claim ("scans too") needs to be stronger than what the feature does today; do not strengthen it.

## Maintenance notes

- OCR accuracy has not been measured by this plan. Do not add words like "accurate" or "perfect" to any of these strings.
- If "Erase the original" or the cover-and-redraw behavior changes, revisit the page body and the description together.
- Deferred: an on-page intro sentence about OCR above the tool, and a short FAQ block with `FAQPage` schema (limited Google rich-result value, mainly helps AI answers).
