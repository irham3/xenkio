# Plan 016: Tool pages follow the landing page design language

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise.
>
> **Drift check (run first)**: `git diff --stat HEAD -- src/components/ui src/components/tools src/components/home src/app/globals.css`
> If an in-scope file changed since this plan was written, compare the "Current state" excerpts with the live code first.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: MEDIUM (shared primitives touch every tool page)
- **Depends on**: plans/011-tool-ux-standard-and-flagship-flow.md (DONE)
- **Category**: design consistency
- **Planned at**: 2026-12-09

## Why this matters

The landing page has its own look: washi paper background, ink text, one asymmetric card shape, dashed row dividers, a solid ink pill for the main action, and mono type only for numbers. The tool pages do not use it. They read as generic component-library output: round pills everywhere, mono labels, mixed shadows, heavy weight on almost every line. The owner flagged this as AI slop on 2026-12-09. Plan 011 fixed the flow but forbade restyling shared primitives, so it could not fix the look.

## Current state (measured 2026-12-09)

| | Landing (`src/components/home`) | Tool pages (`src/features`, `src/components/tools`) |
|---|---|---|
| Page background | `bg-washi` | `gray-50`, white, generic `gray-*` |
| Card shape | `rounded-[0.375rem_1.625rem_1.625rem_1.625rem]`, `border-gray-200`, `shadow-soft`, dashed row dividers (`shelves.tsx`) | `rounded-xl` about 423 uses, `rounded-full` about 473 uses |
| Main button | `bg-solid` pill (ink) | `primary` blue with `shadow-primary` |
| `font-mono` | 2 uses, both numbers | about 403 uses; about 154 combine it with `text-xs` or tracking for labels |
| `uppercase` | 0 | about 15 lines |
| `font-semibold` | headings only | about 1292 uses |
| Shadows | `shadow-soft`, `shadow-lift` | `shadow-sm` 78, `shadow-soft` 23, `shadow-medium` 20, others |

- Fonts are the same on both sides (Gabarito, JetBrains Mono, self-hosted via `next/font`). Fonts are not the problem; the use of mono is.
- `src/components/ui/card.tsx` is stock shadcn: `p-6`, `text-2xl font-semibold`, class `panel`. The landing card shape is inlined in `shelves.tsx` and not reusable.
- `ToolShell` already has the sky header (`from-sky-paper-top to-sky-paper-bottom`). The body below it does not continue the landing language.
- Tokens already exist in `src/app/globals.css`: `--color-washi`, `--color-ink`, `--color-surface`, `--color-solid`, `--shadow-soft`, `--shadow-lift`.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test` | pass |
| Build | `npm run build` | exit 0, no warnings |
| Count mono labels | `grep -rn "font-mono" src/features --include=*.tsx \| grep -E "uppercase\|tracking\|text-xs" \| wc -l` | trends to 0 |

## Scope

**In scope**:
- `docs/tool-design-standard.md` (create; one page)
- `src/components/ui/{card,badge,button,tabs,slider,progress,alert}.tsx`
- `src/components/tools/*` (shared tool chrome)
- `src/app/globals.css` (add tokens or a `.panel` variant only if needed)
- `src/features/image-compressor/**`, `src/features/pdf-compressor/**` (reference pages)
- `src/features/**` for the mono and uppercase cleanup in Step 4 only

**Out of scope** (do NOT touch):
- Landing page components (`src/components/home/**`), navbar, footer
- Fonts: no new family, no change to the two loaded
- Tool logic, engines, workers, data files
- Dark theme token values (restyle must keep both themes passing; do not retune the dark palette)

## Git workflow

- Branch: `feat/tool-design-language` from `master`.
- One commit per step, Conventional Commits, e.g. `feat(ui): landing-style card and button primitives`. No AI attribution lines.
- Before the merge to `master`: open a GitHub issue, then a PR with `Closes #<n>` (repo rule). Do NOT push or open it unless the operator asks.

## Steps

### Step 1: Write the standard (`docs/tool-design-standard.md`, at most one page)

Rules, each checkable by looking at a page:
1. **Surface**: page body on `washi`; cards on `surface` with `border-gray-200` and `shadow-soft`. No other shadow on tool pages, except `shadow-lift` on a single hero-like preview.
2. **One card shape**: asymmetric `0.375rem 1.625rem 1.625rem 1.625rem` for primary panels. Small controls (inputs, selects) use `rounded-lg`. `rounded-full` is for the main button, chips that are filters, and avatars only.
3. **One main action**: solid ink pill (`bg-solid`, hover `bg-solid-hover`). Secondary actions are text links in `primary-800` or a bordered `rounded-lg` button. No blue-filled primary on tool pages.
4. **Mono is for data**: file sizes, counts, hex values, code, numeric readouts. Never for labels, badges, headings or button text. No `uppercase` or tracking on labels.
5. **Weight**: `font-semibold` on headings and the main button only. Body, labels and secondary buttons use `font-medium` or normal.
6. **Rows**: lists of settings or files use dashed dividers (`border-b border-dashed border-gray-200`), not nested cards.
7. **Icons**: Phosphor `weight="bold"`, never `duotone` (about 1121 uses today against 4 on the landing). An icon goes in a button only when it explains the action.
8. **Copy**: plain sentence-case labels. No emoji, no gradient text, no glow.

**Verify**: file exists and is under 70 lines.

### Step 2: Restyle the shared primitives

Change `card`, `badge`, `button`, `tabs`, `slider`, `progress`, `alert` to the standard. Add a `Panel` variant (or a `panel` class variant) that carries the asymmetric shape so tools stop inlining it. Keep every prop and export name unchanged so no caller breaks. Keep focus rings visible and touch targets at least 44 px.

**Verify**: `npm run typecheck && npm run lint` exit 0; open `/tools/image-compressor` and one text tool (`/tools/json-formatter`) in light and dark; no layout break.

### Step 3: Apply to the two reference pages

Image Compressor and PDF Compressor: panels, rows, the result line (sizes in mono, the rest in Gabarito), main Download as the ink pill, secondary actions quiet. Keep the flow from plan 011 unchanged.

**Verify**: manual at 375 px and 1280 px in light and dark; screenshots saved under `scripts/qa/design/` before and after.

### Step 4: Remove mono labels and uppercase across tools

Per feature folder, in batches of about 15: change label and badge uses of `font-mono` to normal type, delete `uppercase` and tracking on labels, change `weight="duotone"` icons to `weight="bold"`, replace `rounded-full` on non-filter chips with `rounded-lg`. Keep mono on code, numbers, hex, sizes. Do this by reading each hit, not by blind replace.

**Verify**: the count command above ends at 0 or a short list that each has a one-line reason in the PR description; `npm run typecheck && npm run lint` exit 0 after every batch.

### Step 5: Visual audit of 10 tools

Image Converter, Image Resizer, Background Remover, Video Compressor, Speech to Text, Edit PDF, PDF to Word, Merge PDF, Split PDF, JSON Formatter. At 375 px and 1280 px, light and dark. Record per tool: matches the standard, or the exception and why (for example editors that need dense controls). Put the table at the end of `docs/tool-design-standard.md`.

**Verify**: 10 rows, each with evidence.

### Step 6: Full gate

`npm run format:check && npm test && npm run build` exit 0 with no warnings. Run the `unslop` check on the changed screens and the Playwright accessibility pass if the repo has one. Run `bla` read-only checks only if the build output changed packaging (it should not).

**Verify**: all exit 0; contrast of text on `washi` and `surface` is at least 4.5:1 in both themes.

## Test plan

- No new test framework. Existing unit tests must stay green.
- One E2E smoke on the Image Compressor: choose a file, result appears, Download is enabled. Reuse the plan 011 case; do not add more.
- Visual checks are manual screenshots, not a snapshot suite.

## Done criteria

- [ ] `docs/tool-design-standard.md` exists with 8 rules and the 10-row audit table
- [ ] Shared primitives match the standard; no export or prop renamed
- [ ] Image Compressor and PDF Compressor restyled, flow from plan 011 intact
- [ ] Label-level `font-mono` and `uppercase` in `src/features` at 0 (or listed exceptions)
- [ ] `npm run typecheck`, `lint`, `format:check`, `test`, `build` exit 0 with no warnings
- [ ] Light and dark both checked at 375 px and 1280 px
- [ ] `plans/README.md` row updated

## STOP conditions

- A primitive change breaks the layout of more than 5 tools in the Step 5 sample (then restyle per tool group instead and report).
- Dark theme contrast falls below 4.5:1 for body or muted text.
- A tool needs dense controls that the standard cannot hold: record it as an exception, do not bend the standard.
- You are about to change the landing page, the fonts, or the dark palette.

## Maintenance notes

- New tools follow `docs/tool-design-standard.md`. A reviewer can check rules 1 to 8 by eye.
- The landing page stays the source of truth: if its look changes, update the standard and the primitives first.
- Reviewer: look at one page on a real phone-size window and in dark mode.
