# Tool design standard

How a tool page looks. The landing page is the source of truth: tool pages use the same paper, ink, card shape and type rules. Each rule can be checked by looking at the page. For how a tool behaves, see [tool-ux-standard.md](tool-ux-standard.md).

1. **Surface.** The page body sits on `washi`. Cards sit on `surface` with `border-gray-200` and `shadow-soft`. No other shadow on tool pages, except `shadow-lift` on one large preview.
2. **One card shape.** Primary panels use `rounded-[0.375rem_1.625rem_1.625rem_1.625rem]`. Inputs, selects and small controls use `rounded-lg`. `rounded-full` is for the main button, filter chips and avatars only.
3. **One main action.** The main button is a solid ink pill (`bg-solid`, hover `bg-solid-hover`). Secondary actions are text links in `primary-800` or a bordered `rounded-lg` button. No blue-filled primary button on a tool page.
4. **Mono is for data.** Use `font-mono` for file sizes, counts, hex values, code and numeric readouts. Never for labels, badges, headings or button text. No `uppercase` and no letter-spacing on labels.
5. **Weight.** `font-semibold` on headings and the main button only. Labels and secondary buttons use `font-medium`. Body text is normal weight.
6. **Rows, not nested cards.** Lists of settings or files use dashed dividers (`border-b border-dashed border-gray-200`).
7. **One highlight at most.** A yellow tape (`#ffe48a`, as in the landing hero) may sit behind the key result number. Optional, never more than one per page.
8. **Plain copy.** Sentence-case labels. No emoji, no gradient text, no glow, no filler words.

## Fonts

Gabarito for text and JetBrains Mono for data, both self-hosted through `next/font`. Do not add a family. A new tool never loads its own font.

## Both themes

Every rule holds in the dark theme through the semantic tokens (`surface`, `solid`, `washi`). Do not hard-code `white` or `gray-900` for a fill. Body and muted text keep at least 4.5:1 contrast in both themes.

## Exceptions

An editor that needs dense controls (for example Edit PDF) may break rule 2 or 6. Record the exception and the reason in the audit table below instead of bending the rule.

## Audit table

Filled in by plan 016, Step 5. One row per tool: matches the standard, or the exception and why.

| Tool | Result | Evidence |
|---|---|---|
