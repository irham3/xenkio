# Plan 012: Add focused format pages (png-to-jpg and friends) without making thin duplicates

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/app/tools/image-converter src/app/sitemap.ts src/features/image-converter src/data/tools.ts`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: MED (search engines may treat near-identical pages as duplicates; see the gate)
- **Depends on**: plans/010-search-that-finds-the-right-tool.md (so the new pages are findable inside the site too)
- **Category**: direction (SEO)
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

People search for the job ("png to jpg", "webp to jpg", "heic to jpg", "jpg to pdf"), not for a tool category. The competitor has one page per format pair. Xenkio has one Image Converter page whose description lists JPG, PNG, WebP and BMP (not AVIF or HEIC, though the tool accepts both as input). A visitor typing "heic to jpg" has no page that says so. The risk is the opposite failure: a dozen pages with the same text rank worse than one good page, so every new page must say something specific and useful. Demand is unmeasured here (no search-data access during the audit), so this plan starts small and asks for evidence before growing.

## Current state

- `src/app/tools/image-converter/page.tsx` and `client.tsx`. The client holds `options` state with `targetFormat: 'jpeg'` as the default (`client.tsx` ~line 20) and supports many output formats (PNG, JPEG, WebP, BMP, ICO, SVG trace, GIF, TIFF) and inputs including AVIF and HEIC/HEIF.
- Each tool page has `export const metadata` plus a JSON-LD `SoftwareApplication` and FAQ headings (`<h2>` questions) but no `FAQPage` schema. Titles follow the root template `'%s | Xenkio'` (`src/app/layout.tsx:21`).
- `src/data/tools.ts` `TOOLS` is the registry; `src/data/tools.test.ts` asserts every tool has a route folder and unique slug. The site is a static export (`output: 'export'`), so every page is a real folder under `src/app/tools/`.
- `src/app/sitemap.ts` lists `TOOLS` hrefs plus `/`, `/tools`, `/how-it-works`.
- Existing PDF-related names: `image-to-pdf`, `pdf-to-image`, `word-to-pdf`, `pdf-to-word` (do not duplicate those).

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
- `src/app/tools/<format-page>/page.tsx` for the first batch (create)
- `src/features/image-converter/format-pages.ts` (create: data for the pages)
- `src/app/tools/image-converter/client.tsx` (accept an optional initial format prop only)
- `src/app/sitemap.ts` (add the new routes)
- `src/data/tools.test.ts` or a new test for the format-page data

**Out of scope** (do NOT touch):
- The converter's algorithms and UI.
- Adding the format pages to the main tool counts ("134 tools" must stay true; these are entry pages to an existing tool, not new tools).
- Translating pages.

## Git workflow

- Branch: `feat/format-pages` from `master`.
- Conventional commits, e.g. `feat(seo): add png-to-jpg and heic-to-jpg entry pages`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Data first

Create `src/features/image-converter/format-pages.ts` exporting an array of entries `{ slug, from, to, title, description, intro, faqs }` for the first batch only: `png-to-jpg`, `jpg-to-png`, `webp-to-jpg`, `jpg-to-webp`, `heic-to-jpg`, `avif-to-jpg`. Each entry's text must be specific to that pair, in plain words (what changes in the file, what happens to transparency, typical size change, quality caveats). Examples of what is specific: PNG→JPG loses transparency (the background becomes a solid colour); HEIC→JPG keeps the photo but drops the live-photo part; AVIF→JPG is for apps that do not open AVIF. Do not invent numbers; do not promise "lossless" where it is not. Each page needs at least 150 words of unique body text and 3 unique FAQs.

**Verify**: a unit test asserts: unique slugs, each `intro` at least 150 words, each entry has 3 FAQs, and no two descriptions are identical.

### Step 2: Pages

Each `src/app/tools/<slug>/page.tsx` renders the existing Image Converter client with the initial format preset (add an optional `initialFormat` prop to `client.tsx`, default unchanged), plus the page's intro and FAQs. Metadata: title `PNG to JPG Converter, Free and Private` style (pair specific, no brand; the template adds `| Xenkio`), description under 160 characters, a canonical URL to itself, JSON-LD `SoftwareApplication` and `FAQPage` built from the same FAQ data. Link from each page to the full Image Converter and to two sibling pages.

**Verify**: `npm run typecheck && npm run lint` → exit 0.

### Step 3: Sitemap and tests

Add the new routes to `src/app/sitemap.ts` from the same data array. Keep them out of `TOOLS` (so the registry test and the "134 tools" count do not change).

**Verify**: `npm test` → pass; after `npm run build`, `out/sitemap.xml` contains all six URLs and the total is 134 tools + static + 6 format pages.

### Step 4: Gate before going further

Run `npm run build`, then run the `seo-page` check from the project's SEO skill (or manually: one H1, unique title and description, canonical present, valid JSON-LD) on two of the new pages.

**Verify**: build exits 0 with no warnings; both pages pass the checks.

### Step 5: Evidence before batch 2 (operator task, not code)

After deploy, the operator checks Google Search Console for impressions and clicks on these six URLs for 4 weeks. Do not add more format pages until at least some show impressions. Record the result under "Outcome" at the bottom of this file.

**Verify**: "Outcome" section exists (may be empty until the 4 weeks pass).

## Test plan

- Data test from Step 1 (uniqueness and minimum length).
- Sitemap check from Step 3.
- No e2e: the converter itself is unchanged.

## Done criteria

- [ ] Six format pages build and render the converter with the right output format preselected
- [ ] Each page has unique 150+ word text, 3 unique FAQs, a self canonical, and `FAQPage` JSON-LD
- [ ] "134 tools" count and `src/data/tools.test.ts` unchanged and passing
- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- You cannot write 150 unique, true words for a pair without padding: drop that pair and report.
- Presetting the format requires changing converter internals beyond one optional prop.
- Search Console shows the pages are excluded as duplicates: stop adding pages and report.

## Maintenance notes

- `FAQPage` rich results are limited by Google to a few site types; the schema here mainly helps AI answers and other crawlers. Do not promise a visible search feature.
- Reviewer: read two pages as a visitor; if a page could be replaced by a sentence ("use the converter"), it is too thin.
- Deferred: PDF format pages (`pdf-to-jpg`, `jpg-to-pdf`) after the image batch shows evidence; Indonesian-language pages if the operator chooses to localize.
