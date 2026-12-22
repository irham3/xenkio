# Tool page design

Design direction "paper sky": calm washi surface, ink text, sky for what you can act on, one pigment per category.
The homepage (`src/components/home/`) and `src/components/tools/tool-frame.tsx` are the reference.

## What the shared frame already renders

`ToolPage` gives every tool route a sky header with the tool icon, the only `h1` (registry title), the registry
description, Start over (once there is work to lose), Save, Full screen and the local/network readout. Below it come
the sheet of paper, the models strip, related tools and the feedback line. A tool must **not** render its own page
title, subtitle, hero band, "100% private" badge, back link or a button that clears everything.

Text under the tool goes in `GuideSection` or `ToolGuide` (`tool-guide.tsx`), starting at `h2`.

Start over mounts a fresh copy of the tool and keeps the old one for eight seconds, so Undo brings back everything. A
tool that stores a draft in the browser adds its path to `src/lib/tool-drafts.ts`. Put `data-idle` on a control that
does not count as work, such as a help link.

## Layout

- The sheet has its own padding and width. No `max-w-[74rem] mx-auto px-4 py-8` wrapper inside a tool. Pass
  `toolClassName="max-w-..."` to `ToolPage` for a narrower sheet.
- The working area comes first: the user should be able to start without scrolling.
- Inside the sheet, group with space, plain headings and dashed lines. `panel` is a tinted area of the paper, for at
  most one group that means something. Never a box in a box.

## How a tool begins

| The tool takes | Use |
|---|---|
| A file | `StartSheet` (`start-sheet.tsx`): what to drop, one button, a sample, Drive, and a scene that shows what this one tool does, built from `start-scene.tsx`. Once a file is there: `AddFiles` |
| Text or code | `Spread` with two `Leaf`s (`spread.tsx`): `ruled` page to write on, result opposite. An empty result shows an `Example` with real input and output |
| Settings that make code | `Spread`: settings left, code right |
| Numbers | `Worksheet` (`worksheet.tsx`): a `Sentence` with `Blank`s where it reads well, and the answer on a `Receipt` |
| Something to look at | That picture is large and first, its controls sit beside or under it |

Samples live in `src/lib/samples.ts` and `public/samples`. Add one only when an existing one cannot show the tool.

## Building blocks

| Need | Use |
|---|---|
| The one main action | `btn-primary` or `<Button>` |
| Other actions | `btn-secondary`, `<Button variant="outline">`, or `link-action` for a quiet one |
| Text input, select, textarea | `field`, or `ruled` for a page of text |
| One of a few options | `Choices` |
| An error | `ErrorSlip` |

## Colour

- `text-ink` headings and values, `text-gray-600` secondary text, `border-gray-200/300` lines.
- Selection, links, focus and progress: `primary` (sky).
- Success, error and warning colours only for those meanings.
- Colours that are the tool's content (palettes, gradients, previews, charts) stay as they are.
- Dark surfaces only for code or preview canvases: `bg-ink`.

### Light and dark theme

The theme is a `dark` class on `<html>` (saved in `localStorage`, set before first paint). Gray, ink, tint and status tokens are remapped in `html.dark` in globals.css, so the classes above work in both themes.

- Page and card fills: `bg-surface`, never `bg-white`. Keep `bg-white` only for a translucent overlay on a dark scrim.
- Solid buttons and badges that carry white text: `bg-solid` and `hover:bg-solid-hover`, not `bg-ink` or `bg-primary-900`. Red and green fills with white text: `bg-danger`, `bg-affirm`.
- Brand-coloured text: `text-brand`, not `text-primary`.
- Anything that must look the same in both themes (code panels, terminals, PDF pages, invoices, QR codes, swatches, tinted cards) gets `theme-fixed` on the element that sets the fixed background.
- Check both themes after a change: text on its background stays at 4.5:1 or better.

## Never

Decorative gradients, gradient text, glass or backdrop blur, glow or coloured shadows, blurred blobs,
purple or indigo decoration, uppercase tracked labels, `font-bold` and heavier (use `font-semibold`),
italic emphasis, emoji as icons, looping decorative animation, `hover:scale`, `transition-all`.

## Type and spacing

Gabarito is global; JetBrains Mono (`font-mono`) only for code, data and file sizes.
4px spacing grid. Controls have soft corners or are full pills; paper objects have square corners. Touch targets at least 44px.
Sentence case. No trailing periods on labels and buttons.

## Behaviour

Do not change what a tool does. Keep every feature, keyboard path and import. Fast text work runs while typing, with no
Convert button.
Motion: `motion/react` for enter and exit of results only; reduced motion is handled globally.
