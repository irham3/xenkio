# Tool design standard

How a tool page looks. The landing page is the source of truth: tool pages use the same paper, ink, card shape and type rules. This file adds checkable rules on top of [design/tool-pages.md](design/tool-pages.md); where they differ, that file wins on layout and this one on detail. For how a tool behaves, see [tool-ux-standard.md](tool-ux-standard.md).

1. **Surface.** The tool is one sheet of paper on `washi`; `ToolSurface` draws it with its shadow. No card with its own shadow inside it, except paper objects such as a receipt or a photo print.
2. **No boxes in boxes.** Group with space, headings and dashed lines. `panel` is a flat tint without a border, at most one per view. Inputs and selects use `field`. `rounded-full` is for buttons, not for tabs.
3. **One main action.** The main button is the solid ink pill (`btn-primary` or `<Button>`). Secondary actions are a bordered pill (`<Button variant="outline">`) or a text link in `primary-800`. No hand-made blue-filled button (`bg-primary-*`) on a tool page.
4. **Mono is for data.** Use `font-mono` for file sizes, counts, hex values, code and numeric readouts. Never for labels, badges, headings or button text. No `uppercase` and no letter-spacing on labels.
5. **Weight.** `font-semibold` on headings and the main button only. Labels and secondary buttons use `font-medium`. Body text is normal weight.
6. **Rows, not nested cards.** Lists of settings or files use dashed dividers (`border-b border-dashed border-gray-200`).
7. **Icons.** Phosphor icons use `weight="bold"`, the same as the navbar. Every icon sets the weight: one without it renders in the thin regular style. No `duotone`; `fill` is for a state (recording, saved, done). No hand-drawn `<svg>` for a caret, upload or similar glyph. An icon sits in a button only when it explains the action (download, upload, add, reset); a decorative icon is dropped, including in front of a section heading or a field label. A status icon (check, warning, info) may stay when it reports a real success or failure. No cliché "AI" icons as decoration (magic wand, sparkle, brain, lightbulb, rocket, lightning, star, confetti, heart, robot, chip, shield badge), and no check or info icon as a bullet or an info-box ornament: an icon stays only if removing it loses meaning.
8. **Plain copy.** Sentence-case labels. No emoji, no gradient text, no glow, no filler words.

## Fonts

Gabarito for text and JetBrains Mono for data, both self-hosted through `next/font`. Do not add a family. A new tool never loads its own font.

## Both themes

Every rule holds in the dark theme through the semantic tokens (`surface`, `solid`, `washi`). Do not hard-code `white` or `gray-900` for a fill. Body and muted text keep at least 4.5:1 contrast in both themes.

## Models and engines

Nothing big downloads by itself. A model, an engine or a language data set is fetched only when the person presses Download: not on page load, not when a file is dropped, not by the service worker's code saving and not by a prefetch.

- Add each one, or each variant, to `src/lib/downloads/catalog.ts` with its exact files and real sizes. That list is the only source of truth for tool pages and My desk, and status is read from the browser cache, never from a `localStorage` flag.
- Address an engine file this site serves with `enginePath()` from `src/lib/engine-path.ts`. The address changes when the file does, so an upgraded app asks for an update and never runs a saved engine from before it.
- Show `DownloadRows` for the tool's own items where the choice is made. Do not write another progress bar or Download button.
- Call `assertDownloaded(id)` in the code that starts it, so no path can fetch an item nobody asked for.
- Features that work without it keep working without it. A file added before the download waits and is processed afterwards.
- Do not put sizes in copy. The row shows the size for this device.

## Exceptions

An editor that needs dense controls (for example Edit PDF) may break rule 2 or 6. Record the exception and the reason in the audit table below instead of bending the rule.

## Audit table

The rows below predate the paper sheet of December 2026 and describe the older panels.

Plan 016, step 5. Checked on the staging build, 10 tools, 375 and 1280 px, light and dark, empty state (before a file or input is added). Result states were checked by hand only for Image Compressor and Face Anonymizer.

| Tool | Result | Evidence |
|---|---|---|
| Image Converter | Meets the standard after a fix | The quality slider was the browser's blue range input; it now uses the shared ink `Slider`. Empty state checked at 375 and 1280 px, light and dark; image added by hand at 375 px. |
| Image Resizer | Meets the standard after a fix | Two native range inputs replaced with the shared `Slider`. Automated check clean in all four combinations. |
| Background Remover | Meets the standard | Same automated check, clean. Editor save and apply buttons use the default ink button after step 4. |
| Video Compressor | Meets the standard | Same automated check, clean. |
| Speech to Text | Meets the standard | Same automated check, clean. |
| Edit PDF | Exception to rule 2 | Same automated check is clean, but the toolbar and dialogs use pill-shaped text inputs (`rounded-full`). Left as is: changing them touches every dialog; decide separately. |
| PDF to Word | Meets the standard | Same automated check, clean. |
| Merge PDF | Meets the standard | Clean; dark screenshot at 375 px checked by eye. |
| Split PDF | Meets the standard | Same automated check, clean. |
| JSON Formatter | Meets the standard after a fix | Output placeholder was set in mono; now sans. |
| Audio Editor and Extract Audio | Meets the standard | Added later. Checked by hand with a file loaded at 375 and 1280 px, light and dark. Shortcut keycaps use mono because they name literal keys. |
| Redact PDF | Exception to rule 2 | Editor checked at 375 and 1280 px, light and dark, with boxes, pending matches and the result shown. The page toolbar's icon buttons (page, zoom, undo) and the Redact and Skip buttons on a found match are round, like the page buttons in Crop PDF, because they sit on the page as one dense toolbar. Found matches show as dashed amber outlines: the colour means waiting for review. |
| Add Page Numbers to PDF | Meets the standard | New tool. Panels, ink pill Download, shared `Slider`, dashed setting rows, mono only for values. Checked at 375 and 1280 px, light and dark, with a PDF loaded. |
| Watermark PDF | Meets the standard | Same shared controls as Add Page Numbers. Checked at 375 and 1280 px, light and dark, with a PDF loaded. |
| Screenshot Beautifier | Meets the standard | New tool. `panel` cards, one ink pill (Download), shared `Slider` and `Switch`, mono only for sizes and found values. Checked with a screenshot loaded at 375 and 1280 px, light and dark. Found items show as dashed amber outlines, as in Redact PDF. |
| Photo Compositor | Meets the standard | New tool. `panel` cards, one ink pill (Download), shared `Slider`, `Choice` and `DownloadRows`, mono only for setting values and the output size. The preview outline and resize handle are drawn on the preview only, never in the saved picture. Checked with a real cut-out at 375 and 1280 px, light and dark. |
| CSV Editor and SQL Studio | Meets the standard | New tool. `panel` cards, ink pill Export button, mono only for the grid, SQL and figures, dashed row dividers. Checked by eye at 375 and 1280 px in both themes. |
| File Encryptor | Meets the standard | New tool. `panel` cards, one ink pill (Encrypt, Decrypt or Download), mono only for keys, sizes and percent, dashed file rows. Checked at 375 and 1280 px, light and dark, in both modes. |
| AI Object Eraser | Meets the standard | New tool. `panel` cards, ink pill Erase while paint is waiting and Download after, step 3 only once something is erased, model choice in a collapsed section, shared `Slider`, 44 px tool buttons, mono only for sizes and readouts. Checked at 375 and 1280 px, light and dark, with a picture loaded. |

## Sliders

Every range control uses `Slider` from `src/components/ui/slider.tsx`; do not use `<input type="range">`. Give each one an `aria-label` or `aria-labelledby`. Exception: the RGB channel sliders in Color Picker keep native inputs because each track is tinted with its own channel colour.

The automated audit did not check sliders. Plan 016 follow-up replaced all 57 other native range inputs.

## Switches, checkboxes and placeholders

An on/off setting uses `Switch` from `src/components/ui/switch.tsx`, never a hand-built toggle. Native checkboxes and radios take the primary accent colour from the base styles. Placeholder text defaults to `gray-600` in the base styles; a lighter placeholder utility is only for text on a fixed dark panel.

## Full sweep

All 135 tools, empty state, 1280 and 375 px, light and dark, measured in the browser on the production build: every visible text node and placeholder against its composited background. After the fixes below no text is under 4.5:1 (3:1 for large text), apart from the `#` prefix on Color Palette swatches, which is decorative and sits on user-chosen colours.

- 281 icons had no weight and 4 were duotone; all are bold now. 65 decorative icons in headings and labels were removed.
- Hand-built toggles in UUID Generator, Password Generator, JSON Formatter, Image Annotator and SVG Optimizer use `Switch`.
- Edit PDF inputs used `bg-white` and turned white-on-white in the dark theme; they use `surface`.
- Low contrast fixed in JWT Debugger (token colours), Line Numberer, Matrix Calculator, PDF Compressor, YAML Validator and Color Palette.
- `shadow-sm`, `shadow-md` and `shadow-lg` became the themed `shadow-soft` and `shadow-medium`.

Not covered: states after a file or input is added, drag-over states and dialogs.
