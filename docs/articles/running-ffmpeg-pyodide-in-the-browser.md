---
title: What it took to run FFmpeg, Pyodide and an image model in a static site
published: false
tags: webassembly, webdev, javascript, opensource
canonical_url: https://xenkio.com
---

<!-- DRAFT for dev.to. Not published. Check every number against the repo before posting. -->

Xenkio is a set of file and developer tools with no backend. It is a static Next.js export, and the heavy work (video compression, PDF to Word, OCR, background removal) happens in the visitor's tab. Here is what broke along the way and what I did about it. The code is AGPL-3.0 at [github.com/irham3/xenkio](https://github.com/irham3/xenkio).

## The shape of it

Each tool is one folder of code. Nothing heavy is imported by the shell, so a JSON formatter never pays for FFmpeg. An engine loads on the page that needs it, the first time it is used.

That one rule decides most of the rest. Engines are big, so they must be lazy, cacheable and cancellable.

## FFmpeg: a worker that survives the bundler

I use `@ffmpeg/ffmpeg` with the single-thread core. That core needs no `SharedArrayBuffer`, so the site does not need cross-origin isolation for it. The multi-thread core would be faster, but the headers it needs break embeds and third-party scripts, and I did not want that cost on every page.

The first bug was the worker. The package's worker file does a dynamic `import()` of the core URL. The bundler rewrote that import and the worker died on start. The fix was to stop bundling it: a small script copies the package's own ESM worker into `public/vendor/ffmpeg` at build time, and the page points `classWorkerURL` at it.

That also fixed offline use. A worker started from a `blob:` URL cannot be cached by a service worker. A worker served from your own origin can.

## Pyodide: PDF to Word

PDF to Word runs Python in the tab. pdf.js reads the layout, and a Python script builds the .docx. Pyodide is about the size of a small app, so it loads only when someone opens that tool, and it is kept in one promise so a second conversion reuses the same engine.

The hard part was not the conversion. It was scanned pages. A page with no text layer gives you nothing to convert, so I run Tesseract on those pages only and feed the recognised lines into the same path. Pages that already have text are never OCRed, so nothing is duplicated.

## Tesseract and the CDN default

Tesseract.js loads its worker from a CDN by default, through a blob. Same problem as FFmpeg: no offline caching, and a network dependency I had promised not to have. The worker and the three WebAssembly cores are copied into `public/vendor/tesseract` and `createWorker` is pointed at them. Language data is downloaded once per language and kept by the service worker.

## Background removal and model weights

Background removal uses transformers.js with ONNX models from Hugging Face. Two things mattered:

- **Pick weights by what the device has.** With WebGPU and 16-bit float support the 16-bit model runs. Without it, an 8-bit quantized one runs. The tool checks the adapter's features before it decides what to download.
- **Say what the download costs.** The tool shows each model's size (44 to 88 MB for the standard one, 123 MB for the high-detail one) before it fetches anything, and a running job can be cancelled.

A model license is also a product decision. The standard model's weights are licensed by BRIA for non-commercial use, so the tool credits it. The high-detail model (BiRefNet-lite) is MIT. Check this before you pick a default.

## The service worker, and when it is ready

Engines downloaded before the service worker controls the page skip the offline cache. So every loader waits for the service worker to take control (with a short timeout, so a browser without one is not stuck). It looks like a small detail. Without it, "works offline" was true on the second visit and false on the first.

## Smaller JPEGs from a wasm encoder

The image compressor started with the browser's canvas encoder. A benchmark against another site's compressor showed the same file size, so there was no edge. I measured MozJPEG (`@jsquash/jpeg`, Apache-2.0) against canvas at equal PSNR on four real photos. It was 9 to 41 percent smaller depending on the quality setting and the photo. It is slower, so it runs in a worker, and the canvas encoder stays as the fallback if the worker fails to load.

One lesson: a synthetic noise image flattered some settings and hid others. I only trusted the numbers once real photos agreed.

## What I would tell myself at the start

1. Decide the license of every model and engine before you build on it.
2. Copy workers into your own origin. Do not rely on a CDN blob if you want offline.
3. Measure against a competitor on the same input before you claim "better".
4. Make every engine cancellable. Users close tabs mid-download.
5. Write down which tools use the network. Mine say so on the page, and the README lists all of them.

If a tool breaks on your files, open an issue. Tool requests are welcome too.
