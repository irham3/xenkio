import type { EraseModelId } from './types';

export interface EraseModel {
    label: string;
    hint: string;
    url: string;
    bytes: number;
    /** WebGPU is tried first. LaMa's Fourier layers do not run on WebGPU, so it uses the processor. */
    webgpu: boolean;
}

/**
 * Measured on three 512 px photo crops with a painted-out region (brick wall, field, pebbles): LaMa scored
 * LPIPS 0.026 and MI-GAN 0.036 (lower is closer to the original). In Chrome on an Apple M-series laptop one
 * region took about 4 s with LaMa (processor), and with MI-GAN 70 ms on WebGPU or 0.3 s on the processor.
 * The 88 MB (92 million byte) LaMa file gave the same scores as the 208 MB one.
 */
export const ERASE_MODELS: Record<EraseModelId, EraseModel> = {
    best: {
        label: 'Best',
        hint: 'LaMa. Rebuilds textures and lines convincingly. A few seconds per area',
        // LaMa (Apache-2.0) as published by OpenCV, pinned to one revision.
        url: 'https://huggingface.co/opencv/inpainting_lama/resolve/aee6d22f0a13e5e35af1c9a1c3afd62841fc6f3f/inpainting_lama_2025jan.onnx',
        bytes: 92_591_623,
        webgpu: false,
    },
    quick: {
        label: 'Quick',
        hint: 'MI-GAN. Small download and fast, softer on busy backgrounds',
        // MI-GAN (MIT, Picsart AI Research), see scripts/eraser-models/fp16.py.
        url: '/models/eraser/migan-512.fp16.onnx',
        bytes: 14_820_334,
        webgpu: true,
    },
};

/** Both models take a square of this many pixels. */
export const MODEL_SIZE = 512;
/** Replaced pixels kept for undo. Each takes 8 bytes (before and after), so this is about 480 MB at most. */
export const MAX_UNDO_PIXELS = 60_000_000;
/** Bigger pictures need more memory than a browser tab can rely on. */
export const MAX_IMAGE_PIXELS = 40_000_000;
export const MAX_IMAGE_SIDE = 16_384;
/** The painted overlay is drawn no larger than this, to spare memory on big photos. */
export const MAX_OVERLAY_SIDE = 2048;
export const BRUSH = { min: 8, max: 120, initial: 36 };
export const MAX_ZOOM = 8;
