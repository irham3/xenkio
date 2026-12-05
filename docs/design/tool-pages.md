# Tool page design

Design direction "paper sky": calm washi surface, ink text, sky for what you can act on, one pigment per category.
The homepage (`src/components/home/`) and `src/components/tools/tool-shell.tsx` are the reference.

## What the shared shell already renders

For every tool route: breadcrumb, tool icon, the only `h1` (registry title), the registry description,
the local/network readout, and related tools. A tool must **not** render its own page title, subtitle,
hero band, breadcrumb, "100% private" badge or back link. Delete them. Keep SEO text blocks (how-to, FAQ)
that sit below the tool, starting at `h2`.

## Layout

- Container: `mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8`. Narrower tools may use `max-w-3xl`.
- The working area comes first: the user should be able to start without scrolling.
- Group controls in `panel`. Input and output sit side by side from `lg` up, stacked below.
- No nested panels inside panels without a reason; separate with space or a hairline.

## Building blocks (globals.css and components/ui)

| Need | Use |
|---|---|
| Surface | `panel` |
| The one main action | `btn-primary` or `<Button>` |
| Other actions | `btn-secondary` or `<Button variant="outline">` |
| Text input, select, textarea | `field` |
| File drop area | `dropzone` |
| Segmented choice | `Tabs`, or buttons with `aria-pressed` styled `rounded-full bg-washi-deep aria-pressed:bg-ink aria-pressed:text-white` |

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
4px spacing grid. Radii: panels from `panel`, controls `rounded-xl` or full pills. Touch targets at least 44px.
Sentence case. No trailing periods on labels and buttons.

## Behaviour

Do not change what a tool does. Keep every feature, label meaning, keyboard path and ARIA name.
Motion: `motion/react` for enter and exit of results only; reduced motion is handled globally.
