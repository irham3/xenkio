# 034: Office to PDF with the real layout (#460)

## Feasibility (2026-12-17)

- ZetaOffice's hosted build is not used: its site sells CDN use in paid packages and states no free terms for
  the binary. LibreOffice itself is MPL-2.0, so a build of it we load ourselves is fine.
- `@bentopdf/libreoffice-wasm` 2.3.1 (MPL-2.0): 77.4 MB to download (247 MB unpacked). It needs shared memory
  (cross-origin isolation) but not JSPI. About 1.3 GB more memory at peak while converting.

## Plan

1. A new tool, so Word to PDF stays light. The two large files come from jsDelivr (this host stops at 25 MiB a
   file); the scripts are served from here; all are saved for offline use.
2. Talk to the package's worker directly: start, convert, result.
3. Only `/tools/office-to-pdf` is isolated. Reached through a link inside the site, the page reloads once.

## Measured

Chrome on an Apple Silicon Mac, three generated files. Download 9.6 s on the test connection. The first file
took 1.3 s including starting the engine, the next ones 0.2 s. Converting worked offline.

| File                                               | Office to PDF                                        | Current Word to PDF                    |
| -------------------------------------------------- | ---------------------------------------------------- | -------------------------------------- |
| report.docx (header, footer, list, table, 2 pages) | 2 pages, "Page 1 of 2", 23 KB                        | 2 pages, total page count lost, 629 KB |
| sales.xlsx (styles, number formats, merged cells)  | 1 page, formats kept, formulas show the saved values | cannot open                            |
| review.pptx (background, bullets, table, shape)    | 2 slides as laid out                                 | cannot open                            |

Not tried: Safari, Firefox, a phone, large or real-world files, and files opened in Microsoft Office for
comparison. No competitor was compared.
