# 021: Natural voices for text to speech (#463)

## Decision

Add Kokoro-82M (Apache-2.0) as a second engine next to the browser's own voices, which stay the free default.
Six voices: af_heart, af_bella, am_michael, am_fenrir, bf_emma, bm_george. Two builds, picked by the user:

| Build | Weights              | Runs on | Download with the runtime |
| ----- | -------------------- | ------- | ------------------------- |
| small | q8 (model_quantized) | WASM    | 117 MB                    |
| full  | fp32 (model)         | WebGPU  | about 350 MB              |

## Licences checked (2026-12-16)

- Kokoro-82M: Apache-2.0. Its card lists CC BY training audio (SIWIS, Koniwa tnc), credited on /credits.
- kokoro-js and phonemizer: Apache-2.0. phonemizer embeds eSpeak NG (GPL-3.0-or-later), compatible with AGPL-3.0.
- Piper: not shipped. The only Indonesian voice (news_tts) is trained on a CC BY-NC-SA 4.0 dataset, and several
  English voices are non-commercial or fine-tuned from the research-licensed lessac voice. Kokoro covers English.
- No Indonesian natural voice is offered. The page says so.
- VoxCPM2: not a browser model at its size; it stays a server prototype in `prototypes/voxcpm2`.

## Measured (2026-12-16, Apple M-series, headless Chrome, 294 characters, 19 s of audio)

| Build | First audio, cold | First audio, warm | Real-time factor |
| ----- | ----------------- | ----------------- | ---------------- |
| small | 7.1 s             | 5.5 s             | 1.13 to 1.15     |
| full  | 3.4 s             | 0.5 s             | 0.08 to 0.10     |

Cold means the model is saved but not yet loaded. Above 1.0 the voice can pause between sentences.
