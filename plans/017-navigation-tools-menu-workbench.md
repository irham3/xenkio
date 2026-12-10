# 017: Navigation: Tools folder, one search, and a My desk page

Status: v3 approved. PR 1 built; PR 2 (My desk) not started. The My desk entry joins the bar and the mobile menu in PR 2, together with the page, so PR 1 ships no broken link. The mockup in `prototypes/navigation/` is local only.

Base the work on `origin/master`; `staging` is behind it.

## Why

- The Documents dropdown is one flat list of about twenty tools.
- Five of the eight categories sit behind "More", which shows names only.
- The mobile menu is a plain list of twelve rows.
- Saved and recent tools exist (plan 004) but cannot be managed or reached from the navigation.
- Theme has two states; after choosing one there is no way back to following the system.

## One place for each thing

| Thing | Lives in |
|---|---|
| Browse by category | Tools folder (menu folders on mobile) |
| All tools | The last tab of the folder; one row in the mobile menu. No separate button in the bar |
| Find a tool, start from a file | Search (⌘K) only |
| Saved, Recent, remember switch, offline tools, link to Your data | `/my-desk` page |
| Theme (light, dark, system) | Bar control; inside the menu on mobile |

Bar: logo, Tools, How it works, Search, My desk, Theme. Mobile: logo, Search, Menu.

Search also shows the three most recent tools before typing, as a shortcut; managing them happens on My desk.

## Design

Keeps the paper look of the home page: coloured folder tabs, taped slips for saved tools, blue photo corners on search, a torn edge on the mobile menu, a tape-coloured rule under group labels.

Not doing: permanent sidebar, tool counts, a tab bar that stays on screen, sponsor blocks.

## Motion

- Lenis: page scroll only, stopped while search or the mobile menu is open.
- Motion: menu, search and toast containers entering.
- GSAP: rows and tape inside those containers; Flip when saved slips move or leave.
- No element has the same property animated by two libraries. Nothing animates under `prefers-reduced-motion`.

## Steps

Two pull requests. Each ends with `format:check`, `lint`, `typecheck`, `test` and `build` clean.

### PR 1: Navbar, Tools menu, search, mobile menu

1. `src/data/tool-groups.ts`: groups for PDF & Documents and Media & Images; other categories flow into columns. One test: every tool in a grouped category is in exactly one group.
2. `src/components/layout/tools-menu.tsx`: the folder, as a native popover. Tabs follow arrow keys; `All tools` sits beside the tab list, not inside it.
3. `src/components/layout/search-modal.tsx`: native dialog with the photo corners, "Start from a file" from `KIND_TOOLS` in `src/lib/file-kinds.ts`, Recent when empty, a Save button on each result.
4. `src/components/layout/mobile-menu.tsx`: category folders, My desk, How it works, All tools, feedback, GitHub, theme.
5. `src/lib/theme.ts`: `setTheme('light' | 'dark' | 'system')`. "system" removes the stored key and follows `prefers-color-scheme`. One test for the three states.
6. Slim `navbar.tsx`; keep its hide-on-scroll behaviour.

### PR 2: My desk page

7. `src/app/my-desk/page.tsx` (noindex): Saved as slips with move, remove and undo, a filter from seven tools up, an empty state, Recent with Clear.
8. `src/lib/saved-tools.ts`: `moveSlug`. One test.
9. "Remember what I open": one stored flag read by `recordVisit`; turning it off clears Recent. Add the key to `LOCAL_DATA_KINDS`.
10. Move the offline pack from `/tools` to My desk; link `/local-data` from it.

## Rules for both

- Existing tokens, font (Gabarito) and tool icons. No new dependency.
- Text contrast at least 4.5:1 in light and dark, checked with axe on every state.
- Scrollable panels get `data-lenis-prevent`.
- Check at 375, 1024 and 1440 px, keyboard only.
