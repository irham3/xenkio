# Plan 036: Photo Compositor, a cut-out placed on another photo

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW (a new tool; shared code is only read, never changed)
- **Depends on**: none
- **Category**: direction
- **Planned at**: commit `0b30b6ec`, 2026-12-17
- **State**: DONE on 2026-12-17. Resizing keeps the subject's foot in place (`resize` in `lib/composite.ts`), and on phones the preview is pinned above the settings.

## Why this matters

The owner asked for an offline "combine two images" tool. A diffusion try-on model works in the browser (`prototypes/vton-webgpu`, 1.7 GB, about 26 s a picture) but has no license that allows commercial use. So we start with classic compositing. Background Remover can already put a cut-out on an uploaded photo, but it stretches the cut-out over the whole canvas (`compose.ts` `drawBackground` covers the canvas and the cut-out fills it). There is no way to move, scale or turn the subject, and its colours don't match the new scene, so the result looks pasted on.

The new tool adds three things: placing the subject (move, scale, rotate, flip), matching its colours to the background, and an edge feather with a contact shadow. No new model is needed: the cut-out reuses Background Remover's worker and download items.

## Current state

- `src/features/background-remover/hooks/use-background-remover.ts`: the worker hook. Call `addImages([file])`, `initModel()` and `processImage(id)` to get `images[i].resultBlob`, a PNG cut-out. It also has `cancelImage(id)`, `selectModel(id)` and `modelStatus` (`isReady`, `isLoading`, `progress`, `error`, `modelId`).
- `src/features/background-remover/components/background-remover.tsx:87-121`: the gate this tool copies. `useDownloaded(\`bg-${modelId}\`)` must be true before `initModel()`, and a saved model starts by itself.
- `src/lib/downloads/catalog.ts:149-158`: the items `bg-standard` and `bg-detailed`. They are reused; nothing is added.
- Tool registration points, as used by `object-eraser`: `src/data/tools.ts`, `src/data/tool-groups.ts` ('media-images' Photos list), `src/components/icons/ki/media-images.tsx` (a glyph is required: `ki.selfcheck.tsx` asserts glyph keys equal tool slugs), and `src/app/tools/<slug>/page.tsx`.
- Exemplar UI: `src/features/object-eraser/components/object-eraser.tsx`. It uses `StepHeading`, `panel` sections, a 44 px `ToolButton`, `Choice` for format, `Slider`, and `DownloadRows compact` inside a `<details>` model choice.
- Rules: `docs/tool-design-standard.md` (washi and panel, one ink pill, mono only for data, bold Phosphor icons, `Slider` and `Switch` only) and `docs/tool-ux-standard.md` (auto-run, settings next to the result, Download as the one primary action, Reset to defaults, progress and Cancel, 44 px targets).

## Commands

- `npm run typecheck`, `npm run lint`, `npx vitest run src/features/photo-compositor`, `npm run build`. The build also runs `scripts/og-images.mjs` and the offline manifest.
- `npx tsx src/components/icons/ki/ki.selfcheck.tsx` (check how the repo runs selfchecks first; grep `selfcheck` in `scripts/`).

## Scope

**In scope:** `src/features/photo-compositor/**` (new), `src/app/tools/photo-compositor/page.tsx` (new), and one entry each in `src/data/tools.ts`, `src/data/tool-groups.ts` and `src/components/icons/ki/media-images.tsx`. Also the audit rows in `docs/tool-design-standard.md` and `docs/tool-ux-standard.md`, plus this plan's row in `plans/README.md`.

**Out of scope:** any change to `src/features/background-remover/**` (import only), `catalog.ts`, `public/_headers` (Background Remover is not cross-origin isolated, so this tool isn't either), new dependencies, and new models.

## Steps

1. **`lib/composite.ts` (pure, no React).**
   - `Placement { x, y, scale, rotation, flip }`: centre in background pixels, `scale` is the drawn subject height divided by the background height, `rotation` is in degrees.
   - `Look { match, feather, shadow }`, each 0..1.
   - `labStats(rgba, useAlpha)`: Lab mean and std from at most about 65k sampled pixels, alpha-weighted for the subject.
   - `matchColours(image, from, to, strength)`: Reinhard transfer in Lab, with the std ratio clamped to [0.6, 1.6] and blended by strength. `strength = 0` returns the pixels unchanged.
   - `hitTest(point, placement, w, h)`: returns 'handle', 'body' or null, using the rotated box.
   - `drawComposite(ctx, background, subject, silhouette, placement, look, outScale)`: background, then a contact shadow (the silhouette squashed to 12 % height at the foot point and blurred), then the subject.
   - Feathering is done once per change by blurring the alpha (`ctx.filter = blur`) and masking with `destination-in`.
   - **Verify**: `npx vitest run src/features/photo-compositor` passes.
2. **`hooks/use-cutout.ts`.** Wraps `useBackgroundRemover` for a single subject. It exposes `setSubject(file)`, `status`, `cutout` (an `ImageBitmap` or blob URL), `cancel`, `modelId` and `selectModel`. It starts the model only when `useDownloaded('bg-<id>')` is true, exactly as at `background-remover.tsx:87-121`.
3. **`components/stage.tsx`.** A focusable canvas.
   - Pointer drag moves the subject. The corner handle scales it. Wheel scales it. Arrow keys move it (Shift for larger steps), `+` and `-` scale it.
   - A dashed outline and handle are drawn in the preview only.
   - The canvas is sized by `ResizeObserver` and devicePixelRatio, with height at most 70vh.
4. **`components/photo-compositor.tsx`.**
   - Step 1 Subject (drop zone, cut-out status with progress and Cancel, model choice in `<details>` with `DownloadRows`).
   - Step 2 Background (drop zone).
   - Step 3 Place it (stage beside settings at `lg`; the settings are Match colours, Edge softness, Shadow, Size, Turn, Flip, Reset to defaults).
   - Step 4 Download (PNG or JPEG via `Choice`, one ink Download pill, output size in mono).
   - Colour matching re-runs 300 ms after a change.
   - Export is capped at 16.7 MP (the Safari canvas limit) and says so when it scales down.
5. **Register** the tool in `tools.ts`, `tool-groups.ts` and the glyph, and add `app/tools/photo-compositor/page.tsx` with `ToolPage` and a `ToolGuide` FAQ (privacy, models and licenses, tips).
6. **Check** in the browser at 375 and 1280 px, light and dark, with real photos. Then run typecheck, lint, tests and build, and add the audit rows.

## Test plan

`src/features/photo-compositor/lib/composite.test.ts`, following `src/features/background-remover/lib/fit-size.test.ts`:

- (a) `matchColours` at strength 0 is the identity, and at strength 1 the subject's mean L moves to the target's within 1.
- (b) `hitTest` finds the body and the handle on a rotated, flipped placement, and returns null outside.

## Done criteria

- [ ] typecheck, lint and build exit 0 with no warnings; the new tests pass.
- [ ] The ki selfcheck passes (glyph keys equal tool slugs).
- [ ] Nothing in `src/features/background-remover/**` or `catalog.ts` changed (`git diff --stat`).
- [ ] With no model downloaded, nothing is fetched until Download is pressed.

## STOP conditions

- `useBackgroundRemover` cannot serve one subject without changing it. Report back instead of editing it.
- Canvas `filter` is missing in a target browser in a way that breaks the result rather than only losing softness.

## Maintenance

If Background Remover's hook or download IDs change, this tool breaks with them. Grep for `photo-compositor` when touching `use-background-remover.ts` or the `bg-*` items. Colour matching is global, so the background's light direction is not matched. A later version could sample only the area around the subject.
