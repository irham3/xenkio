# Plan 006: "Got a file?" on the homepage, a shortlist of tools by file type

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/app/\(marketing\)/page.tsx src/components/home src/lib`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW
- **Depends on**: plans/004-recent-and-favorites.md (both add a section to the home page; do 004 first to avoid conflicts)
- **Category**: direction
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

Both competing tool sites start from the file: drop anything and see what you can do with it. Xenkio starts from the tool name, which fails when a visitor knows their file but not what to call the job ("I have a scan, what now?"). A shortlist by file type gets them to the right tool in one step. This version does **not** carry the file into the tool (no tool accepts a handed-over file today), so the copy must say so honestly; hand-off is deferred.

## Current state

- `src/app/(marketing)/page.tsx` composes the home page: `<HeroSection /> <MostUsed /> <Shelves />` (Plan 004 adds `<SavedTools />` after `<MostUsed />`).
- Tool registry: `src/data/tools.ts` exports `TOOLS: ToolData[]`; each has `slug`, `title`, `description`, `href`, `categoryId`. Helper `toolsBySlug(slugs)` in `src/lib/tool-slug.ts` returns tools in order and silently skips unknown slugs.
- Card look to reuse: `src/components/home/most-used.tsx` (`Link` cards with `ToolIcon`, `CATEGORY_TINTS`).
- Tests: vitest, node only, `src/**/*.test.ts`. Pattern: `src/data/tools.test.ts` (registry integrity).
- Verified to exist as tool slugs on 2026-12-05 (re-verify in Step 2; do not guess others): `image-compressor image-converter image-resizer image-cropper background-remover image-to-pdf exif-viewer metadata-editor favicon-generator image-annotator face-anonymizer merge-pdf split-pdf pdf-compressor edit-pdf sign-pdf pdf-to-word pdf-to-image protect-unlock-pdf crop-pdf compare-pdf stamp-pdf pdf-reader video-compressor video-to-gif speech-to-text sound-recorder json-formatter json-to-csv data-checker zip-extractor markdown-editor word-counter doc-to-md word-to-pdf svg-optimizer html-formatter text-cleaner`. `csv-studio` does NOT exist in Xenkio.
- Privacy: choosing a file in the browser reads only its name and type; nothing may be read, stored, or sent. Do not call `file.arrayBuffer()`, `FileReader`, or `URL.createObjectURL`.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test -- file-kinds` | all pass |
| Build | `npm run build` | exit 0, no warnings |

## Scope

**In scope**:
- `src/lib/file-kinds.ts` (create: pure logic and the mapping)
- `src/lib/file-kinds.test.ts` (create)
- `src/components/home/file-finder.tsx` (create)
- `src/app/(marketing)/page.tsx` (render the section)

**Out of scope** (do NOT touch):
- Any tool under `src/features/` or `src/app/tools/`: no hand-off of the chosen file.
- Analytics: do not log file names, types, or choices.
- `src/components/layout/search-modal.tsx`.

## Git workflow

- Branch: `feat/file-finder` from `master`.
- Conventional commit, e.g. `feat(home): suggest tools from the type of a chosen file`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Pure logic in `src/lib/file-kinds.ts`

Export a `FileKind` union (`'image' | 'pdf' | 'video' | 'audio' | 'document' | 'data' | 'archive' | 'text'`), a `KIND_TOOLS: Record<FileKind, string[]>` of slugs (3–8 per kind, taken from the verified list above; for example `pdf`: `edit-pdf merge-pdf split-pdf pdf-compressor sign-pdf pdf-to-word pdf-to-image protect-unlock-pdf`; `image`: `image-compressor image-converter image-resizer background-remover image-to-pdf exif-viewer`; `video`: `video-compressor video-to-gif speech-to-text`; `audio`: `speech-to-text sound-recorder`; `document` (docx): `doc-to-md word-to-pdf`; `data` (json/csv): `json-formatter json-to-csv data-checker`; `archive` (zip): `zip-extractor`; `text` (txt, md, html, svg): `markdown-editor word-counter text-cleaner html-formatter svg-optimizer`), and `kindOf(name: string, mime: string): FileKind | null`. Decide by MIME prefix or exact type first, then by extension (case-insensitive); return `null` when unknown. No `window`, no React.

**Verify**: `npm run typecheck` → exit 0.

### Step 2: Tests in `src/lib/file-kinds.test.ts`

Model on `src/data/tools.test.ts`. Cases: every slug in `KIND_TOOLS` exists in `TOOLS` (this is the gate that catches wrong or removed slugs); `kindOf` returns the right kind for `scan.PDF`, `photo.jpeg`, `clip.mp4`, `notes.md`, `data.csv`, and for an empty MIME with a known extension; `kindOf('mystery.xyz', '')` is `null`.

**Verify**: `npm test -- file-kinds` → all pass. If a slug is missing, remove it from the mapping, do not add a fake tool.

### Step 3: Component `src/components/home/file-finder.tsx`

`'use client'`. A section titled "Got a file?" with a dashed drop area, a visible "Choose a file" button (a real `<input type="file">` with a label; keyboard and screen-reader accessible), and drag-and-drop on the area. On a file, call `kindOf(file.name, file.type)` and show: the kind in plain words, then the cards for `toolsBySlug(KIND_TOOLS[kind])`. Unknown kind → "We do not have a tool for this type yet." with a link to `/tools`. Always show this line under the area: `Nothing is read or uploaded. Pick the file again inside the tool.` Reuse the card look from `most-used.tsx`. Respect `prefers-reduced-motion` if you animate anything; simplest is not to animate.

Use only `file.name` and `file.type`. Do not read file contents, create object URLs, or store anything.

**Verify**: `npm run typecheck && npm run lint && npm run format:check` → exit 0; `grep -n "arrayBuffer\|FileReader\|createObjectURL" src/components/home/file-finder.tsx` → no output.

### Step 4: Place it on the home page

In `src/app/(marketing)/page.tsx`, render `<FileFinder />` after `<MostUsed />` (and after `<SavedTools />` if Plan 004 is merged), before `<Shelves />`.

**Verify**: `npm run typecheck` → exit 0.

### Step 5: Full gate and manual check

Run `npm test && npm run build`. Then `npm run dev`: choose a PDF → Edit PDF, Merge PDF, and others appear; drop a `.png` → image tools; choose a `.xyz` → the fallback message. Confirm in DevTools Network that choosing a file causes no request.

**Verify**: build exits 0 with no warnings; the three manual cases behave as described; no network request on file selection.

## Test plan

`src/lib/file-kinds.test.ts` (Step 2) is the whole test plan. No DOM test; the component is thin.

## Done criteria

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] `src/lib/file-kinds.test.ts` passes, including the "every slug exists" case
- [ ] `grep -n "arrayBuffer\|FileReader\|createObjectURL" src/components/home/file-finder.tsx` returns nothing
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- A slug you want to list is not in `TOOLS`: remove it; do not invent or add tools.
- You find yourself reading file contents to decide the kind.
- The section cannot be placed without touching `hero-*.tsx` files.

## Maintenance notes

- Update 2026-12-14: the hand-off is built. `src/lib/file-handoff.ts` holds the file in memory, `FileHandoff` in the tools layout puts it into the tool's file input, and typing tools use `useHandedText`. `sound-recorder` left the audio list because it cannot open a file.

- Adding a new tool means deciding whether it belongs in `KIND_TOOLS`; the "every slug exists" test only catches removals, not omissions.
- Deferred and valuable: hand the chosen file to the tool so the visitor does not pick it again. That needs each tool to accept an initial file (for example through a short-lived in-memory store); start with `image-compressor`, `merge-pdf`, and `edit-pdf`, and only then change the copy of the privacy line.
- Reviewer: confirm the privacy line is still true, i.e. still no reading, storing, or sending of the file.
