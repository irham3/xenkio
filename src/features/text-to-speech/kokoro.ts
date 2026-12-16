/** Kokoro-82M, the natural voice model. It speaks English only. */
export const KOKORO_REPO = 'onnx-community/Kokoro-82M-v1.0-ONNX';

// Two builds of the same model. Without a GPU the 8-bit one is the sensible download, but it generates a
// little slower than it speaks; the full weights on WebGPU are far faster than playback.
export const KOKORO_MODELS = {
    small: {
        downloadId: 'tts-kokoro',
        dtype: 'q8',
        device: 'wasm',
        file: 'onnx/model_quantized.onnx',
        bytes: 92_361_116,
        name: 'Kokoro natural voices, small',
        detail: 'Runs on the processor. Slower: it takes several seconds to start and can pause between sentences.',
    },
    full: {
        downloadId: 'tts-kokoro-full',
        dtype: 'fp32',
        device: 'webgpu',
        file: 'onnx/model.onnx',
        bytes: 325_532_232,
        name: 'Kokoro natural voices, full',
        detail: 'Runs on the graphics chip (WebGPU) and generates much faster than it speaks.',
    },
} as const;

export type KokoroSize = keyof typeof KOKORO_MODELS;

// The six voices offered, the best rated ones in the model card's VOICES.md for each accent and gender.
export const KOKORO_VOICES = {
    af_heart: 'Heart (American, female)',
    af_bella: 'Bella (American, female)',
    am_michael: 'Michael (American, male)',
    am_fenrir: 'Fenrir (American, male)',
    bf_emma: 'Emma (British, female)',
    bm_george: 'George (British, male)',
} as const;

export type KokoroVoice = keyof typeof KOKORO_VOICES;

export interface KokoroRequest {
    size: KokoroSize;
    chunks: string[];
    voice: KokoroVoice;
    speed: number;
}

export type KokoroResponse =
    | { type: 'audio'; samples: Float32Array<ArrayBuffer>; rate: number }
    | { type: 'done' }
    | { type: 'error'; error: string };
