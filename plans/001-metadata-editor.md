# 001: Metadata Editor v1

Written against `1b74e5c`. Status: done.

## Goal

New client-only tool at `/tools/metadata-editor` (category `security-privacy`). No new dependency.

## Scope

| Input | Edit | Remove all |
|---|---|---|
| PDF | Info fields; only changed ones are written; XMP is deleted | Info, XMP, PieceInfo and unreachable objects |
| DOCX, XLSX, PPTX (and macro variants) | core.xml and app.xml fields | core/app personal fields, custom properties, thumbnail |
| JPEG | none | APP/COM segments and trailing data; orientation and ICC profile kept |
| Any file | commands for macOS or Windows: created, modified, download origin | |

Out: per-field EXIF editing, video, audio, PNG, comments and tracked changes inside documents.

## Files

- `src/features/metadata-editor/lib/{jpeg,office,pdf,commands}.ts` and `metadata.selfcheck.ts`
- `src/features/metadata-editor/components/metadata-editor.tsx`
- `src/app/tools/metadata-editor/{page,client}.tsx`
- `src/data/tools.ts`, `src/components/icons/ki/security-privacy.tsx`

Reuse: `loadPdfDocument`, `EncryptedFileError`, `downloadBlob` (merge-pdf/lib/pdf-utils), `readJpegOrientation` (image-to-pdf/lib). Page pattern: `src/app/tools/exif-viewer/`. Design: `docs/design/tool-pages.md`.

## Done when

- `bun src/features/metadata-editor/lib/metadata.selfcheck.ts` passes
- `JITI_JSX=1 npx jiti src/components/icons/ki/ki.selfcheck.tsx` passes
- `npm run lint` and `npm run build` report no errors or warnings
- One edit and one removal work in the browser
