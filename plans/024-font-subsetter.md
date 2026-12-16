# Font subsetter and converter

Issue #458.

1. Engines: HarfBuzz's subsetter from `harfbuzzjs` (MIT, 684 KB) and the Google WOFF2 encoder from `wawoff2` (MIT, with Brotli, MIT; 949 KB), served from `/vendor/font` and downloaded on request.
2. TTF, OTF and WOFF are read in the page; WOFF is written with the browser's own deflate. No outline conversion.
3. All name records are kept. fsType and licence names are shown, with a warning where the font forbids changes.
4. Reference for size: `pyftsubset` from fontTools on the same font and characters.

Measured on Georgia (370.7 KB), Latin preset, all name records kept in both:

| Output | This tool | pyftsubset 4.69                      |
| ------ | --------- | ------------------------------------ |
| TTF    | 64.5 KB   | 64.5 KB                              |
| WOFF   | 42.6 KB   | 42.2 KB                              |
| WOFF2  | 35.8 KB   | not measured (brotli module missing) |
