# 031: Offline translator (#441)

## Plan

1. Opus-MT models through transformers.js, one per direction (about 108 MB), with Indonesian and English both
   ways, and M2M100 418M (about 640 MB, MIT) for any pair. NLLB is left out: its licence is non-commercial.
2. Pinned revisions, with each model's size, author and licence shown where it is picked and in the notices.
3. Translate sentence by sentence in a worker, so progress can be shown and the work stopped.
4. Text keeps its line breaks, subtitles their times. Word files are read as plain text only.

## Measured

2026-12-17, Chrome on an Apple Silicon Mac, WASM.

| Model            | 1,008 Indonesian words to English | First five sentences, with model load |
| ---------------- | --------------------------------- | ------------------------------------- |
| Opus-MT id to en | 13.9 s                            | 1.3 s                                 |
| M2M100 418M      | 89.3 s                            | 3.3 s                                 |

Spot check of five everyday sentences each way. Opus-MT English to Indonesian was right except for stiff
wording. Opus-MT Indonesian to English got three right; "pesanan" (order) came out as "message" and
"uang pengembalian" as "return money". M2M100 got all five right in meaning, both ways. SRT timing was
unchanged, a .docx gave its two paragraphs, and Stop ended a running translation.

The other language pairs were not tried. No competitor's site was compared. The Opus-MT cards give
Apache-2.0 for most pairs and CC BY 4.0 for en-de, zh-en and ru-en; each is listed with its own.
M2M100 (MIT) did not download in a temporary browser profile, which has little storage.
