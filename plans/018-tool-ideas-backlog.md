# 018: Tool ideas backlog (local, in the browser)

Status: TODO. A backlog, not one plan. Turn each picked row into its own numbered plan before building it.

Written 2026-12-15 against `6b81beb7`. Every idea runs on the device, with no upload, using what Xenkio already ships (ffmpeg.wasm, transformers.js / ONNX, Tesseract, pdf.js, mediabunny) or one new WASM engine downloaded on demand, like the existing engines.

Pick by: how many people search for it, whether a good local version exists elsewhere, and engine size. Apply the quality gate in `README.md`: measure against the best competitor on the same input before calling it better.

## New tools: on-device AI

| Idea | Engine | Notes |
|---|---|---|
| Subtitle burn-in (auto captions on a video) | Whisper (transformers.js) + ffmpeg `subtitles` | Builds on the existing transcription; styled captions, SRT/VTT out |
| Offline translate (text, SRT, documents) | Opus-MT or NLLB small (ONNX) | Big model; show the download size first (plan 013) |
| Vocal remover / stem split | Demucs or MDX ONNX | Heavy; needs WebGPU, with a slow CPU path and an honest time estimate |
| Chat with a PDF | Small embedding model + Chrome built-in AI or WebLLM | Answers quote pages; no answer without a source |
| PII scrubber (text, PDF, image) | NER model + OCR boxes | Redacts names, phone numbers, IDs; burn-in, not an overlay |
| Token counter for LLM prompts | tiktoken / tokenizers WASM | Small and searched a lot |
| Click-to-cut object (SAM) | SlimSAM ONNX | Next step after the background remover |
| Depth map / 3D photo | Depth Anything small | Exports PNG depth and a parallax clip |
| Photo dedupe / near-duplicate finder | CLIP or pHash | Works on a folder; nothing leaves the device |
| Document scanner (photo to flat PDF) | OpenCV.js edges + perspective | Pairs with the OCR tool for a searchable PDF |
| Jump cut (remove silences in video) | WebAudio RMS + ffmpeg | Popular with creators; keep a margin slider |
| Math OCR (photo to LaTeX) | Texify / pix2tex ONNX | Check accuracy on real photos first |

## New tools: WASM engines

| Idea | Engine | Notes |
|---|---|---|
| Python runner and `.ipynb` viewer | Pyodide | Run cells locally; no kernel server |
| Image to SVG (vector trace) | vtracer (Rust/WASM) | Color tracing, better than potrace for photos |
| CV / résumé builder | Typst WASM | Templates, PDF out, text stays selectable |
| Searchable PDF (OCR layer) | Tesseract + pdf-lib | Text layer under the scanned image |
| PDF tables to Excel | pdf.js text positions + SheetJS | Measure against a known table set |
| Open any archive (rar, 7z, tar) | libarchive.js | Extract without installing anything |
| Font subsetter / converter | harfbuzz subset WASM | woff2 out, glyph preview |
| SQLite viewer | sql.js | Open `.db`, run queries, export CSV |
| Office to PDF with real layout | LibreOffice WASM (ZetaOffice) | Very large; only if size is acceptable |
| Flash a device / ADB in the browser | WebSerial, WebUSB | Chrome only; say so on the page |
| Rename photos by EXIF date | exifr | Batch rename, zip out |

## Improvements to existing tools

- Text to speech: add Piper or Kokoro voices (and check VoxCPM2) for natural speech, Indonesian included.
- Word to PDF: keep layout by rendering pages, with a text layer.
- HTTP status checker: follow redirects without a third-party service (today it leans on redirectcheck.org).
- GIF maker: gifski (WASM) for better color.
- Face anonymizer: add video, not just photos.
- Meeting notes: summaries with Chrome built-in AI when present, nothing when not.
- Audio editor: a podcast preset (level, noise, compressor), and Reverb & Echo as an effect.
- CSV editor: more formats (TSV, JSON lines, Excel).
- Image converter: JPEG XL and AVIF through jSquash.
- Merge tools that do the same job under two names.

## Rejected for now

- Anything that needs a server, an account or an API key.
