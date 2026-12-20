import type { Detail, ExtendModel, FrameId } from './types';

export const FRAMES: { id: FrameId; label: string; ratio?: number; hint: string }[] = [
    { id: '1:1', label: '1:1', ratio: 1, hint: 'Square post' },
    { id: '4:5', label: '4:5', ratio: 4 / 5, hint: 'Portrait post' },
    { id: '9:16', label: '9:16', ratio: 9 / 16, hint: 'Story, Reels, Shorts' },
    { id: '16:9', label: '16:9', ratio: 16 / 9, hint: 'Video, desktop wallpaper' },
    { id: '3:2', label: '3:2', ratio: 3 / 2, hint: 'Camera photo, landscape' },
    { id: '2:3', label: '2:3', ratio: 2 / 3, hint: 'Camera photo, portrait' },
    { id: '4:3', label: '4:3', ratio: 4 / 3, hint: 'Phone photo, landscape' },
    { id: '3:4', label: '3:4', ratio: 3 / 4, hint: 'Phone photo, portrait' },
    { id: '21:9', label: '21:9', ratio: 21 / 9, hint: 'Banner, ultrawide' },
    { id: 'custom', label: 'Custom', hint: 'Set each side yourself' },
];

/**
 * Quick is MI-GAN (the object eraser's Quick model). LaMa, the eraser's Best model, was tried and left out: on
 * holes that reach the edge of the frame it paints grey bands, or streaks once the edge is mirrored.
 */
export const FILL_MODEL = 'quick' as const;

export const EXTEND_MODELS: Record<ExtendModel, { label: string; hint: string; downloadId: string }> = {
    quick: {
        label: 'Quick',
        hint: 'MI-GAN, 15 MB. Seconds per picture. Draws near the picture; a large change gets a soft background',
        downloadId: `erase-${FILL_MODEL}`,
    },
    best: {
        label: 'Best',
        hint: 'Stable Diffusion Inpainting, 2 GB. About a minute on a graphics card. Draws new scenery to the edges',
        downloadId: 'extend-best',
    },
};

const SD_REPO = 'jdp8/sd-inpainting-onnx-notune-fp16';
const SD_REVISION = 'fb156fe97f17162b18a8c763d3a7851d5b5c9998';
export const sdFile = (path: string, bytes: number) => ({
    url: `https://huggingface.co/${SD_REPO}/resolve/${SD_REVISION}/${path}`,
    bytes,
});

/**
 * Stable Diffusion 1.5 Inpainting (CreativeML OpenRAIL-M), as a 16-bit ONNX export. The text encoder is left
 * out: the prompt never changes, so its output is computed once and shipped as two small files.
 */
export const DIFFUSION = {
    unet: sdFile('unet/model.onnx', 1_721_445_669),
    encoder: sdFile('vae_encoder/model.onnx', 136_760_394),
    decoder: sdFile('vae_decoder/model.onnx', 99_140_058),
    prompt: { url: '/models/extend-photo/prompt-v1.f16', bytes: 118_272 },
    negativePrompt: { url: '/models/extend-photo/negative-prompt-v1.f16', bytes: 118_272 },
    /** Long side of the canvas the model draws on; the model was trained at 512 and holds together up to here. */
    longSide: 768,
    steps: 20,
    /** How strongly the prompt steers each step; 5 kept the scene natural without washing it out. */
    guidance: 5,
    licenceUrl: 'https://huggingface.co/spaces/CompVis/stable-diffusion-license',
};

/** The long side of the canvas the model works on. Larger is sharper but slower: more squares to fill. */
export const DETAILS: Record<Detail, { label: string; hint: string; longSide: number }> = {
    standard: {
        label: 'Standard',
        hint: 'Works at about 1,000 pixels. A few seconds on a graphics card',
        longSide: 1024,
    },
    detailed: {
        label: 'Detailed',
        hint: 'Works at about 2,000 pixels: sharper new area, about four times as long',
        longSide: 2048,
    },
};
/**
 * How far, in working pixels, one fill may reach from what is already known. With the guide beyond it, 128
 * scored best on test photos: 256 left the guide unused and drifted, 64 smeared into streaks.
 */
export const REACH = 128;
/**
 * The model draws new area until the picture has grown by this factor. Further out MI-GAN invents smears and
 * blotches, and drawing in several steps only builds on them, so the rest of the frame is a soft background.
 */
export const MAX_DRAWN_GROWTH = 1.6;
/** Each side may grow by at most this share of the picture's own width or height. */
export const MAX_SIDE_SHARE = 1;
/** The finished picture may hold at most this many pixels, so the browser does not run out of memory. */
export const MAX_OUTPUT_PIXELS = 64_000_000;
