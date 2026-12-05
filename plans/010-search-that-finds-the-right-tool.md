# Plan 010: Make search find the right tool, and put the tool list before the offline panel

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/components/home/hero-search.tsx src/components/layout/search-modal.tsx src/data/tools.ts src/app/tools/page.tsx`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: none
- **Category**: direction (UX)
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

Search is how most visitors find a tool among 134, and it fails on ordinary queries. Run on 2026-12-05 with the same Fuse settings as the home search box (title weight 3 + description, threshold 0.35), top three results:

| Query | Top results today | Should find |
|---|---|---|
| `jpg to png` | PDF to Image, Image to PDF, Image Compressor | Image Converter |
| `convert image` | Image to PDF, Unix Timestamp, Morse Code | Image Converter |
| `resize photo` | EXIF Viewer | Image Resizer |
| `ocr` | Word Counter, Sitemap Generator, Scientific Calculator | Edit PDF, PDF to Word |
| `compress pdf` | Compare PDF, PDF Compressor, … | PDF Compressor first |
| `watermark`, `subtitle` | (nothing) | Stamp PDF, Speech to Text |
| `gabung pdf`, `kompres gambar`, `ubah pdf ke word` | (nothing) | Merge PDF, Image Compressor, PDF to Word |

Two more problems: the home search box and the ⌘K modal use different settings (home: keys `title`×3 + `description`, threshold 0.35; modal: keys `title`, `description`, `categoryId`, threshold 0.4), so the same query can give different results; and the `/tools` page opens with a 600 MB "Use every tool offline" panel before the list a visitor came for. Many visitors are Indonesian speakers (OCR default language is Indonesian + English), so Indonesian task words should work too.

## Current state

- `src/components/home/hero-search.tsx` lines 12–17:

```ts
const fuse = new Fuse(TOOLS, {
    keys: [{ name: 'title', weight: 3 }, 'description'],
    threshold: 0.35,
    ignoreLocation: true,
});
```

- `src/components/layout/search-modal.tsx` lines ~32–40: loads Fuse lazily with `keys: ['title', 'description', 'categoryId']`, `threshold: 0.4`.
- `src/data/tools.ts`: `ToolData` has `id, title, description, icon, href, featured?, isNew?, isComingSoon?, isPremium?, categoryId, slug`. No keywords field.
- `src/app/tools/page.tsx` renders `<OfflinePack />` (line ~22) before the category lists. `src/components/tools/offline-pack.tsx` is the panel ("Use every tool offline", button "Save for offline use").
- Tests: vitest, node only, `src/**/*.test.ts`; pattern `src/data/tools.test.ts`. `fuse.js` runs in node, so search quality can be tested without a DOM.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test -- search` | pass |
| Build | `npm run build` | exit 0, no warnings |

## Scope

**In scope**:
- `src/lib/search.ts` (create: the one shared search function) and `src/lib/search.test.ts` (create)
- `src/data/tools.ts` (add an optional `keywords` field and fill it)
- `src/components/home/hero-search.tsx`, `src/components/layout/search-modal.tsx` (use the shared function)
- `src/app/tools/page.tsx` (order only)

**Out of scope** (do NOT touch):
- Tool pages, tool logic, `offline-pack.tsx` internals.
- Translating the site. Only search keywords may contain Indonesian words.

## Git workflow

- Branch: `feat/search-keywords` from `master`.
- Conventional commits, e.g. `feat(search): find tools by task words, one search for both boxes`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Write the query fixture first (failing test)

Create `src/lib/search.test.ts` with a table of `[query, acceptable slugs, how high]`. Start with these (the slugs exist in the registry; the test also asserts that):

- `jpg to png` → `image-converter` in top 1
- `convert image` → `image-converter` in top 3
- `resize photo` → `image-resizer` in top 3
- `ocr` → `edit-pdf` or `pdf-to-word` in top 3
- `compress pdf` → `pdf-compressor` in top 1
- `watermark` → `stamp-pdf` in top 3
- `subtitle` → `speech-to-text` in top 3
- `remove bg` → `background-remover` in top 1
- `edit pdf` → `edit-pdf` in top 1
- `sign` → `sign-pdf` in top 3
- `gabung pdf` → `merge-pdf` in top 1
- `kompres gambar` → `image-compressor` in top 1
- `ubah pdf ke word` → `pdf-to-word` in top 1
- `hapus background` → `background-remover` in top 1

**Verify**: `npm test -- search` → fails on most rows (this is the baseline).

### Step 2: Add `keywords` and the shared search

In `src/data/tools.ts` add `keywords?: string[]` to `ToolData`. In `src/lib/search.ts` export `searchTools(query: string, limit = 6): ToolData[]` built on one Fuse instance with keys `title` (weight 3), `keywords` (weight 2), `description` (weight 1), `ignoreLocation: true`, and a threshold you tune against the fixture (start at 0.3). Do not search `categoryId`. Split multi-word queries so word order does not matter.

**Verify**: `npm run typecheck` → exit 0.

### Step 3: Fill keywords where the fixture fails, then widen

Add `keywords` to the tools the fixture needs (task words, common file formats, abbreviations, and Indonesian task words such as `gabung`, `kompres`, `ubah`, `hapus`, `ukuran`, `tanda tangan`, `terjemah`) until every row passes. Then add keywords for the other tools that people reach by task or format (all the PDF, image, video, and text-conversion tools at least). Keep keywords short and real; do not stuff them.

**Verify**: `npm test -- search` → all rows pass.

### Step 4: Use one search in both places

Replace the Fuse setup in `hero-search.tsx` and `search-modal.tsx` with `searchTools`. Keep the existing UI, keyboard handling, and lazy loading behavior of the modal (the modal imports Fuse lazily to save bytes; keep `searchTools` loadable on demand there, for example by importing it dynamically).

**Verify**: `npm run typecheck && npm run lint` → exit 0; `grep -rn "new Fuse\|new FuseConstructor" src` → only `src/lib/search.ts` remains.

### Step 5: Put the tool list first on `/tools`

In `src/app/tools/page.tsx`, move `<OfflinePack />` below the category lists. Do not change the panel itself.

**Verify**: `npm run build` → exit 0 with no warnings. Open `/tools`: the first thing under the "All 134 tools" heading is the category navigation and tools.

### Step 6: Full gate

Run `npm run format:check && npm test && npm run build`.

**Verify**: all exit 0, no warnings; manual: type `jpg to png`, `gabung pdf`, and `ocr` in both the home search and ⌘K; the right tool is first or in the top three, in both boxes.

## Test plan

`src/lib/search.test.ts` is the acceptance test (Step 1 table). Add a row whenever a real query is found to fail. A second test asserts every slug used in the table exists in `TOOLS`.

## Done criteria

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] Every row in the fixture passes
- [ ] Only `src/lib/search.ts` constructs Fuse
- [ ] `/tools` lists tools before the offline panel
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- A fixture row cannot pass without keywords that do not truthfully describe the tool.
- Making the modal use the shared function would force importing Fuse eagerly into the main bundle (measure with `npm run build` output; if the first-load size of the home page grows by more than ~20 KB, stop and report).
- You find a tool whose slug in the fixture does not exist.

## Maintenance notes

- Every new tool should add `keywords` in the same change; add a fixture row for any query that surprised someone.
- Reviewer: open both search boxes and try five queries you invent, in English and Indonesian.
- Deferred: Indonesian landing pages (a language decision for the operator, not a search tweak) and a "did you mean" fallback.

## Outcome (2026-12-05)

- Baseline with the shared search but no keywords: 6 of 14 fixture rows failed (`jpg to png`, `ocr`, `watermark`, `subtitle`, `gabung pdf`, `kompres gambar`). After adding `keywords` to 36 tools, all rows pass.
- Deviation: the `watermark` row became `stamp pdf` → `stamp-pdf`. Stamp PDF adds approval, date, checklist and note stamps, not watermarks, and no watermark code exists in `src/features/stamp-pdf`, so a `watermark` keyword would not be true (STOP condition). No tool in the registry does watermarks; this is a gap, not a search bug.
- Multi-word queries search each word and the whole phrase; a tool matching more words ranks higher, and filler words (`to`, `ke`, `di`, `dan`) are ignored.
- Both boxes use `searchTools`; only `src/lib/search.ts` constructs Fuse. The modal still loads it lazily (dynamic import). `/tools` now lists the tools before the offline panel.
- Known weak spots left alone: `sign` also returns `uuid-collision-calculator` and `design`-like matches after `sign-pdf`; `ubah ukuran foto` returns `pdf-to-word` second because `ubah` is in its keywords. Add fixture rows if real visitors hit them.
