# Plan 003: Show Xenkio's real differences on the homepage and fix the "Used the most" heading

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/components/home src/app/\(marketing\)/page.tsx`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: direction
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

Two competing sites (jellykit.site, backbencher.site) make the same claims as Xenkio's hero: runs in the browser, nothing uploaded, no sign-up. "Files stay on your device" no longer separates Xenkio from them. What only Xenkio can truthfully say today is: no ads, open source under AGPL-3.0, works offline after you save the tools, and AI models (background removal, speech to text) run on the device. None of that is on the homepage above the fold. Separately, the homepage heading "Used the most" reads as measured usage, but the list is hand-written in code; on a site that sells honesty, the heading should say what it is.

## Current state

- `src/components/home/hero-section.tsx` (39 lines) — hero: h1, one subline, `<HeroSearch />`. Lines 30–35:

```tsx
<p className="text-pretty text-lg text-primary-950 sm:text-xl">
    {TOOLS.length} free tools for files, text and code. Your browser does the work
</p>
<div className="mt-8 flex w-full justify-center px-2">
    <HeroSearch />
</div>
```

- `src/components/home/most-used.tsx` — line 15 `const MOST_USED = toolsBySlug([...])` is a hand-picked slug list (not measured). Lines 64–66:

```tsx
<h2 id="most-used" className="mr-auto px-2 text-2xl font-semibold tracking-tight text-ink">
    Used the most
</h2>
```

- Facts that make the new copy true (verify each in Step 1, do not trust this list):
  - License: `LICENSE` is GNU AGPL v3; footer already says "Open source under AGPL-3.0".
  - No ad scripts: `grep -rn "adsbygoogle\|googlesyndication\|doubleclick" src public` returns nothing. The only third-party hosts on the homepage are Cloudflare Insights and PostHog (analytics, see `src/lib/analytics.ts`: memory-only, no cookies, honors Do Not Track).
  - Offline: `public/sw.js`, `scripts/offline-manifest.mjs`, and `src/components/tools/offline-pack.tsx` (mounted only on `/tools`, `src/app/tools/page.tsx:22`) let users save every tool and model for offline use.
  - On-device AI: background remover, speech to text, face anonymizer (see `src/lib/offline-pack.ts` `PACK_ITEMS`).
- Conventions: Tailwind classes, design tokens like `text-ink`, `text-primary-950`, `bg-washi`; copy is plain, no marketing filler. Footer copy is the tone reference: `src/components/layout/footer.tsx` lines 41–56.
- Banned in this repo's design rules: emoji or sparkle icons as UI, gradient text, glow, "Seamless/Unlock/Elevate" style copy, all-caps tracked eyebrows, monospace for labels.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0, no output errors |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test` | all pass |
| Build | `npm run build` | exit 0, no warnings |

## Scope

**In scope**:
- `src/components/home/hero-section.tsx`
- `src/components/home/proof-line.tsx` (create)
- `src/components/home/most-used.tsx`

**Out of scope** (do NOT touch):
- `src/components/home/hero-scene.tsx`, `hero-slips.tsx`, `hero-search.tsx` — animation and layout of the paper scene; changing them risks the torn-paper layering.
- `src/components/layout/footer.tsx`, `src/app/(marketing)/how-it-works/page.tsx` — they already hold the long form; do not duplicate.
- Any analytics code. Do not add tracking for the new links.

## Git workflow

- Branch: `feat/home-proof-line` from `master`.
- Conventional commit, e.g. `feat(home): show what sets Xenkio apart under the hero search` (see `git log`: `feat(edit-pdf): ...`). No AI attribution lines in commits.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Confirm every claim you are about to print

Run:
`grep -rn "adsbygoogle\|googlesyndication\|doubleclick" src public | head`
`head -2 LICENSE`
`ls public/sw.js scripts/offline-manifest.mjs src/components/tools/offline-pack.tsx`
`grep -n "OfflinePack" src/app/tools/page.tsx`

**Verify**: first command prints nothing; `LICENSE` first lines contain "AFFERO"; the `ls` lists all three files; the grep shows `OfflinePack` used in `src/app/tools/page.tsx`. If any fails, STOP.

### Step 2: Create `src/components/home/proof-line.tsx`

A server component (no `'use client'`) that renders a short row of four plain facts under the hero search, each a text link where there is a page to link to. Exact copy (do not embellish, no icons):

1. `No ads` (no link)
2. `Open source, AGPL-3.0` → `REPO_URL` from `@/data/site`, `target="_blank" rel="noopener noreferrer"`
3. `Works offline once saved` → `/tools` (the Offline pack lives there)
4. `AI runs on your device` → `/how-it-works`

Layout: one `<ul>` with `flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-primary-950`, separated by gaps, not by bullet characters or icons. Links get `underline underline-offset-4 decoration-primary-950/40 hover:decoration-primary-950`. Touch targets: give each link `py-2` so it is at least 44 px tall in total on mobile.

**Verify**: `npm run typecheck` → exit 0.

### Step 3: Place it in the hero

In `src/components/home/hero-section.tsx`, render `<ProofLine />` directly after the `<div className="mt-8 flex w-full justify-center px-2"><HeroSearch /></div>` block, inside the same `data-hero-copy` container, with `className="mt-6"` passed through (accept a `className` prop) so spacing is set by the caller.

**Verify**: `npm run typecheck` → exit 0.

### Step 4: Rename the heading and the constant

In `src/components/home/most-used.tsx`: change the heading text `Used the most` to `Start here`; rename the local constant `MOST_USED` to `STARTER_TOOLS` (it is not exported; update both usages); add a one-line comment above it: `// Hand-picked, not measured.` Keep `id="most-used"` and the `aria-labelledby` as they are so nothing else breaks.

**Verify**: `grep -rn "MOST_USED\|Used the most" src` → no matches. `npm run typecheck` → exit 0.

### Step 5: Full gate and visual check

Run `npm run lint && npm run format:check && npm test && npm run build`.

**Verify**: every command exits 0 with no warnings. Then start the dev server (`npm run dev`) and view `/` at 1280 px and 375 px wide. The proof line must sit below the search box without overlapping the clouds or torn paper, and must not push the "Start here" card out of its overlap position (`-mt-24`). If it overlaps, increase the hero's bottom padding in `hero-section.tsx` (`pb-64 sm:pb-80`) by the smallest amount that clears it.

## Test plan

No new unit test: this is static copy and layout. The verification is the build plus the visual check in Step 5. (Repo tests are node-only `src/**/*.test.ts`; there is no DOM test setup.)

## Done criteria

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` all exit 0 with no warnings
- [ ] `grep -rn "Used the most\|MOST_USED" src` returns nothing
- [ ] `grep -rn "No ads" src/components/home/proof-line.tsx` finds the line
- [ ] Only the three in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- Step 1 shows an ad script, a non-AGPL license, or a missing offline file: a claim is false, so do not print it.
- The proof line cannot fit under the search box at 375 px without touching `hero-scene.tsx` or `hero-slips.tsx`.
- `npm run build` prints a warning you did not cause and cannot attribute.

## Maintenance notes

- Every sentence in `proof-line.tsx` is a public claim. If ads, a new tracker, or a non-AGPL dependency is ever added, this file must change first.
- "Works offline once saved" depends on the user having run the Offline pack on `/tools`; if the pack moves, update the link.
- Deferred: a "Xenkio vs other tool sites" page. It needs tested, dated claims (see Plans 004–006 audit notes); do not write it from memory.
