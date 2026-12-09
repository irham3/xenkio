import type { UpscaleModelId, UpscaleSettings } from './types';

export interface UpscaleModel {
    label: string;
    /** What it is good at, shown under the choice. */
    hint: string;
    url: string;
    bytes: number;
    /** Input window side for fixed-size models; dynamic models take any size. */
    fixedWindow?: number;
    /** Takes a noise cleanup strength (0 to 1). */
    denoise?: boolean;
}

/**
 * Measured on six test crops (photo, face, screenshot, illustration, low light, JPEG at quality 40), downscaled ×4 and
 * upscaled back; the PR that added this tool lists the table. Photo was the best perceptual score (LPIPS) per
 * megabyte and is the only one that cleans noise; Faithful had the best PSNR and SSIM on five of six; Anime kept
 * text and line art the crispest.
 */
export const UPSCALE_MODELS: Record<UpscaleModelId, UpscaleModel> = {
    photo: {
        label: 'Photo',
        hint: 'Sharp and quick. Cleans noise and JPEG blocks',
        // Real-ESRGAN general x4v3 (BSD-3), converted by scripts/upscaler-models/export.py.
        url: '/models/upscaler/realesr-general-x4v3-dni.fp16.onnx',
        bytes: 4_907_032,
        denoise: true,
    },
    anime: {
        label: 'Anime and line art',
        hint: 'Clean, crisp edges for drawings, comics and screenshots',
        // Real-ESRGAN x4plus anime 6B (BSD-3), converted by scripts/upscaler-models/export.py.
        url: '/models/upscaler/realesrgan-x4plus-anime-6b.fp16.onnx',
        bytes: 9_019_168,
    },
    faithful: {
        label: 'Faithful',
        hint: 'Closest to the original, natural faces, no invented detail. Slower; best on clean photos',
        // RealPLKSR x4 (MIT, dslisleedh/PLKSR) from darktable's ONNX export, converted by scripts/upscaler-models/export.py. Fixed 256 × 256 input.
        url: '/models/upscaler/realplksr-x4.fp16.onnx',
        bytes: 14_980_195,
        fixedWindow: 256,
    },
};

export const MODEL_SCALE = 4;
/** Window side for models that take any size. Smaller after the GPU runs out of memory. */
export const TILE_WINDOW = 256;
export const SMALL_TILE_WINDOW = 128;
export const TILE_MARGIN = 16;
export const TILE_BLEND = 16;

/**
 * The biggest output this tool builds. A 12 MP photo at 2× is 48 MP; at 4× it would be 192 MP, which needs over
 * 1.5 GB in a tab. Canvas sides over 16384 px also fail in some browsers.
 */
export const MAX_OUTPUT_PIXELS = 50_000_000;
export const MAX_OUTPUT_SIDE = 16_384;

export const DEFAULT_SETTINGS: UpscaleSettings = {
    model: 'photo',
    size: '4x',
    width: 0,
    // 0.3 scored best on noisy test photos and within 0.02 LPIPS of off on clean ones.
    denoise: 0.3,
    format: 'image/png',
    quality: 0.9,
};
