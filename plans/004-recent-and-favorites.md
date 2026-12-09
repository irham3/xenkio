# Plan 004: Add Recent and Favorites, stored only in the browser

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/components/tools/tool-shell.tsx src/app/\(marketing\)/page.tsx src/hooks src/lib`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: none (Plan 003 touches other files on the same page; do 003 first if you can, to avoid merge noise)
- **Category**: direction
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

The two competing tool sites both have "Recent" and "Favorites", and it is their most useful hub feature once a visitor uses more than one tool. Xenkio has 134 tools and no way to return to the ones you used. Both lists can live in `localStorage`, with no server and no change to the privacy claim.

## Current state

- `src/components/tools/tool-shell.tsx` (114 lines, client component) wraps every tool page. It finds the tool with `TOOLS.find((entry) => entry.href === pathname)` (line 17) and renders the header with the `<h1>{tool.title}</h1>` (around lines 70–76). Imports include `TOOLS` from `@/data/tools` and `toolSlug` from `@/lib/tool-slug`.
- `src/app/(marketing)/page.tsx` composes the home page: `<HeroSection /> <MostUsed /> <Shelves />`.
- `src/lib/tool-slug.ts`:

```ts
export function toolSlug(tool: ToolData): string { return tool.href.replace('/tools/', ''); }
export function toolsBySlug(slugs: string[]): ToolData[] { /* tools for the slugs, in order; unknown skipped */ }
```

- Exemplar for reading `localStorage` safely in a statically exported app, reading after hydration so server HTML matches: `src/components/tools/offline-pack.tsx` (uses `useSyncExternalStore`, key `'xenkio-offline-pack'`, a `parseSaved` function that never throws). Match its key style: `xenkio-<name>`.
- Exemplar for a small shared hook: `src/hooks/use-debounce.ts`, exported from `src/hooks/index.ts`.
- Exemplar for a card list on the home page: `src/components/home/most-used.tsx` (Link cards with `ToolIcon`, `CATEGORY_TINTS`). Reuse that card look; do not invent a new one.
- Tests: vitest, node environment only, files `src/**/*.test.ts`. Pattern: `src/data/tools.test.ts`. There is no DOM test setup; keep logic in pure functions so it is testable.
- The site is a static export (`out/`), so nothing can be read from `localStorage` on the server. Saved data must render only after hydration and must not change the server HTML.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test -- saved-tools` | all pass |
| Build | `npm run build` | exit 0, no warnings |

## Scope

**In scope**:
- `src/lib/saved-tools.ts` (create: pure logic)
- `src/lib/saved-tools.test.ts` (create)
- `src/hooks/use-saved-tools.ts` (create) and its export in `src/hooks/index.ts`
- `src/components/tools/favorite-button.tsx` (create)
- `src/components/tools/tool-shell.tsx` (add button and record a visit)
- `src/components/home/saved-tools.tsx` (create)
- `src/app/(marketing)/page.tsx` (render the new section)

**Out of scope** (do NOT touch):
- `src/components/layout/search-modal.tsx` — integrating saved tools into search is a later step.
- Any analytics code: do not send favorites or visits to PostHog or anywhere else.
- Per-tool feature folders under `src/features/`.
- Cross-tab sync (`storage` event) and accounts.

## Git workflow

- Branch: `feat/recent-and-favorites` from `master`.
- Conventional commits, e.g. `feat(home): remember recent and favorite tools in this browser`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Pure logic in `src/lib/saved-tools.ts`

Export:
- `FAVORITES_KEY = 'xenkio-favorites'`, `RECENT_KEY = 'xenkio-recent'`, `RECENT_LIMIT = 8`.
- `parseSlugs(raw: string | null, valid: ReadonlySet<string>): string[]` — JSON-parse; return only strings that are in `valid`, deduplicated, in order; return `[]` on `null`, bad JSON, or non-array. Never throw.
- `pushRecent(list: string[], slug: string, limit = RECENT_LIMIT): string[]` — move or add `slug` to the front, deduplicate, cut to `limit`.
- `toggleFavorite(list: string[], slug: string): string[]` — add to the end if absent, remove if present.

No React, no `window` in this file.

**Verify**: `npm run typecheck` → exit 0.

### Step 2: Tests in `src/lib/saved-tools.test.ts`

Model on `src/data/tools.test.ts`. Cases: `parseSlugs` drops unknown slugs, duplicates, non-strings, bad JSON, and `null`; `pushRecent` moves an existing slug to the front without duplicating and respects the limit; `toggleFavorite` adds then removes.

**Verify**: `npm test -- saved-tools` → all pass.

### Step 3: Hook `src/hooks/use-saved-tools.ts`

`'use client'`. Provide `{ favorites, recent, toggleFavorite, recordVisit }` for a given list of valid slugs (derive from `TOOLS` with `toolSlug`). Read both keys after hydration (follow `offline-pack.tsx`: `useSyncExternalStore`, server snapshot is the empty list so server HTML is unchanged). Writes go in `try/catch` and are silent on failure (storage may be blocked or full). Export it from `src/hooks/index.ts`.

**Verify**: `npm run typecheck && npm run lint` → exit 0.

### Step 4: Favorite button in the tool header

Create `src/components/tools/favorite-button.tsx`: a button with `aria-pressed`, visible label text "Save" / "Saved" (not an icon alone), at least 44 px tall. In `tool-shell.tsx`, render it next to the `<h1>` for the current tool and call `recordVisit(slug)` in a `useEffect` keyed on the slug. Keep the existing `view-transition` icon markup unchanged.

**Verify**: `npm run typecheck && npm run lint` → exit 0.

### Step 5: Home section `src/components/home/saved-tools.tsx`

Client component. Render nothing when both lists are empty (no empty-state clutter, and no layout shift for first-time visitors). When there is data, render a heading "Your tools" with two groups, "Favorites" and "Recent", using the same card look as `most-used.tsx` (smaller is fine). Add one line of small text: `Saved in this browser only.` In `src/app/(marketing)/page.tsx`, render it between `<MostUsed />` and `<Shelves />`.

**Verify**: `npm run typecheck && npm run lint && npm run format:check` → exit 0.

### Step 6: Full gate and manual check

Run `npm test && npm run build`. Then `npm run dev`: open a tool, press Save, open two other tools, return to `/`. "Your tools" must show the favorite and the two recents; reloading keeps them; a fresh private window shows nothing.

**Verify**: build exits 0 with no warnings; the manual flow above works; DevTools Network shows no new requests caused by saving.

## Test plan

Unit tests only for the pure functions in `saved-tools.test.ts` (Step 2). Do not add DOM or e2e tests; the repo has none for the home page.

## Done criteria

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] `src/lib/saved-tools.test.ts` exists and passes
- [ ] `grep -rn "localStorage" src/lib/saved-tools.ts` returns nothing (the file stays pure)
- [ ] No file outside the in-scope list changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- The server-rendered home HTML changes for a first-time visitor (hydration warning in the console).
- The favorite button cannot be placed without altering the tool header's view-transition markup.
- You need to touch an out-of-scope file.

## Maintenance notes

- A tool that is renamed or removed silently disappears from the lists because `parseSlugs` filters on valid slugs. No migration needed.
- Reviewer: check there is no network call and no analytics event tied to these lists, and that `Saved in this browser only.` stays accurate.
- Deferred: saved tools in the search modal, cross-tab sync, and a "Clear" control (add if users ask).
