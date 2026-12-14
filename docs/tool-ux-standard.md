# Tool flow standard

One checklist for how a tool behaves from choosing a file to downloading the result. Each rule can be checked by looking at the page.

1. **Choose, then get a result.** If the work takes under about a second on a typical photo or small document, run it automatically with the defaults and show the result. No "Compress" or "Convert" button for the first run.
2. **Settings sit next to the result**, never only below the fold on a phone. Changing a setting re-runs automatically after a short pause (300 ms) when the work is fast. When the work is slow, show an Apply button instead.
3. **One primary action: Download.** Add more, Remove and Reset are visually quieter.
4. **Show what changed.** Before and after size, and a before and after view when the output is an image.
5. **Safe defaults and Reset to defaults** whenever there are three or more settings.
6. **Slow work (over about 2 seconds)** shows progress and a Cancel button, and the page stays responsive.
7. **Errors say what to do**, for example "This PDF is encrypted. Remove its password first", not "Something went wrong".
8. **Keyboard and phone.** Every control is reachable with Tab and has a visible focus ring. Touch targets are at least 44 px.
9. **Files can be recognised at a glance.** Every list of files shows a thumbnail with a large preview on hover, focus or tap, and a PDF preview scrolls through all its pages. Use `FilePreview` from `src/components/tools/file-preview.tsx`; `BatchList` and `OutputFiles` already include it. A tool that opens its own PDF while previews are on the page reads pages with `getPdfPage`, never `document.getPage`.

Editors such as Edit PDF, Audio Editor, Video Editor and the CSV Editor are exceptions to rule 1: the person decides what to change, so there is nothing to run first. Video Editor is also an exception to rule 3: Export comes first because a video export takes seconds, then Download is the main button on the result. Record exceptions in the table below instead of bending the tool.

## Applied

- Image Compressor: compresses as soon as files are chosen (two at a time), re-runs 300 ms after a setting changes, one Download or Download all (ZIP) button, Reset to defaults. Measured on a 6 MP JPEG: the size updated 367 ms after moving the Quality slider.
- PDF Compressor: keeps its Compress button because the run takes 1 to 2 seconds and the result depends on the level. Cancel all is visible during a run, Reset to defaults sits under the settings, and a damaged PDF now says what to try next.
- Add Page Numbers to PDF and Watermark PDF (built to this standard on 2026-12-10): each PDF is stamped as soon as it is added and again 300 ms after a setting changes. A live preview of the first chosen page sits beside the settings and shows the real output, with a zoom for small numbers. Download or Download all (ZIP) is the only primary button, Reset to defaults appears once a setting changes, and Cancel is shown while files are processed. A locked PDF links to Protect / Unlock PDF, and text a standard font cannot draw is named in the settings. Checked at 375 and 1280 px in both themes.

## Audit of other tools

Observed in the running app on 2026-12-07 by loading the tool, adding a small test file where one applies, and listing the controls that appeared. "Not run" means only the empty page was inspected.

| Tool | Observed | Rules it breaks |
|---|---|---|
| Background Remover | A test photo was added; the page showed model sizes (44 to 88 MB, 123 MB), a loading percentage and Remove, but no Cancel while the model loaded. Starts by itself once the model is ready. | 6 (no Cancel while loading) |
| Image Converter | After adding a photo the only way forward was the "Convert images" button; Reset all is present. | 1 (a fast conversion waits for a button) |
| Image Resizer | After adding a photo: Crop, Reset, an aspect ratio lock and Download image were all on the page at once. | Meets the standard |
| Video Compressor | Not run (needs a video). The empty page offers the file picker and Import. | Not judged |
| Speech to Text | Not run (needs audio). The empty page offers language, Record from microphone, Transcribe files, Import, Copy, Export, Clear. | Not judged |
| Edit PDF | A two page PDF loaded straight into the editor with Download, Undo, Redo, page controls and text tools. | Exception to 1 (editor) |
| Video Editor | A 30 s 1080p MP4 opened into the preview with a filmstrip timeline, In and Out fields, crop, rotate, speed and volume, then Export. Export stays disabled until something changes. A lossless trim finished in 39 ms; re-encodes showed progress and Cancel. After export: before and after size, length and frame, then Download. Undo, redo, Reset all edits and keyboard shortcuts are on the page. | Exception to 1 and 3 (editor) |
| PDF to Word | After adding a PDF: Change file and Convert to Word. | 1 if the conversion is fast on small files; not timed |
| Merge PDF | After adding a PDF: Add PDF, Rotate, Remove, Clear all and Merge PDF. The button is needed because the order matters. | Meets the standard |
| Split PDF | After adding a PDF: page selection with All, Odd, Even and Split PDF. The button is needed because the pages are chosen first. | Meets the standard |
| JSON Formatter | Format, Minify, Tree view, TypeScript, Apply formatting, Save, Copy and Clear were all visible with the input. | Meets the standard (output view not inspected) |
| Audio Editor | A WAV opened straight into the waveform with Play, zoom, Undo, Redo, selection times and the effects list; Export is the one main button, with progress and Cancel for slow work. | Exception to 1 (editor) |
| Extract Audio from Video | Same editor opened for a video; the audio track loads into the waveform and Export saves it. | Exception to 1 (editor) |
| PDF Organizer | Two PDFs were added; thumbnails, quick actions and one Download PDF button appeared with input and saved sizes. Saving shows a Saving state with Cancel, but no percentage. | 6 (no percentage while saving) |
| AI Image Upscaler | PNGs of 128 to 512 px and a 12 MP JPEG. Settings sit beside the result; Photo, Anime and Faithful, 4×, fit to width and JPEG output all ran on WebGPU. A tile count with Cancel shows while it works, a too-large 4× says which width to use, and a broken file says what to open instead. Download is the main button, with Download all (ZIP) for batches. With the graphics card hidden, the built export fell back to the processor and finished. | None found |
| Redact PDF | Checked on 2026-12-10 with a three page test PDF (one page turned 90 degrees with an offset CropBox): search with presets, drawn and keyboard-moved boxes, undo, OCR on image-only pages, export with both methods and an independent check of the output bytes, 375 and 1280 px, light and dark. One primary action (Redact and download) with progress and Cancel; OCR also has progress and Cancel. | Exception to 1 (editor: the person marks what to hide) and to 2 on phones (the export settings sit below the page view, step 3) |
| CSV Editor and SQL Studio | Checked on 2026-12-10. Files become tables as soon as they are chosen (a one million row, 33 MB CSV in 0.4 s). Cleaning, SQL and charts run only when asked. Export is the one primary button. Loading, queries and exports show elapsed time and Cancel. SQL errors name the line and say what to check. | Exception to 1 (editor) |
| File Encryptor | Checked on 2026-12-10. Numbered steps; one primary action (Encrypt or Decrypt, then Download) with percent progress and Cancel; files can be dropped anywhere; leave guard while working and while a new secret key is not downloaded; wrong passphrase, damaged and non-age files say what to do. Takes files and folders (picker or drop), keeps folder structure, and can retry the files that failed. Public keys are collapsed under an Advanced link. Encrypt and decrypt checked with the server stopped after saving for offline use. 375 and 1280 px, light and dark. | Exception to 1 (nothing can run before a passphrase or key is given) |
| Screenshot Beautifier | Checked on 2026-12-10. A pasted, dropped or chosen screenshot is framed with the defaults at once, and OCR starts by itself with progress and Cancel. One primary action (Download); Copy and Hide all are quieter. Background, frame and size are on show; the other settings and the keyboard box tools sit under More options. Reset to defaults appears once a setting changes. Found items stay visible until hidden, and a line beside Download says how many. Several screenshots can be added at once and downloaded as a ZIP. Boxes can be drawn, moved and resized, with undo and redo. Checked offline on the production build after saving for offline. | Exception to 1 (editor: the person chooses what to hide) |
| AI Object Eraser | Checked on 2026-12-10 against the production build. Brush, rectangle and lasso work with mouse and keyboard shortcuts, Subtract takes marks back, and emulated touch draws, pinches and pans; Erase, Undo, Redo, Cancel, both models, PNG, JPEG and WebP export and the before and after slider ran. Outside the painted area and its soft edge the pixels were identical. There is no size cap: a 12000 × 9000 picture was erased in strips. The download size is shown before the first run, with progress and Cancel; the model choice is collapsed. After Save for offline, with the server stopped and DNS blocked, both models erased and all three formats saved. | Exception to 1 (editor: the person marks what to erase) |
