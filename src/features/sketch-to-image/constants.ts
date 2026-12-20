import { DIFFUSION, sdFile } from '@/features/extend-photo/constants';
import type { FollowId, StyleId } from './types';

export const SKETCH_DOWNLOAD_ID = 'sketch-to-image';

/**
 * Stable Diffusion 1.5 Inpainting with the whole canvas open, started from the drawing instead of pure noise.
 * It shares the UNet and image encoder and decoder with Extend Photo's Best model; the text encoder and its
 * tokenizer come on top, so any description can be typed.
 */
export const SKETCH = {
    unet: DIFFUSION.unet,
    encoder: DIFFUSION.encoder,
    decoder: DIFFUSION.decoder,
    textEncoder: sdFile('text_encoder/model.onnx', 246_390_788),
    vocab: sdFile('tokenizer/vocab.json', 1_059_962),
    merges: sdFile('tokenizer/merges.txt', 524_619),
    /** Long side of the canvas the model draws on. It was trained at 512; much larger repeats objects. */
    longSide: 512,
    steps: 30,
    /**
     * The detail pass: the picture redrawn at this long side, keeping this share of the noise schedule. At 768 a
     * square's attention layers need a 340 MB buffer, past what graphics cards allow.
     */
    detailLongSide: 704,
    detailStrength: 0.35,
    /** How strongly the description steers each step. */
    guidance: 7.5,
    licenceUrl: DIFFUSION.licenceUrl,
};

/** Words that keep the model away from common failures in every style. */
const NEGATIVE =
    'blurry, low quality, deformed, distorted, disfigured, ugly, text, watermark, signature, frame, border';

export const STYLES: Record<StyleId, { label: string; hint: string; prompt: string; negative: string }> = {
    photo: {
        label: 'Photo',
        hint: 'Real-looking, natural light',
        prompt: 'a photo of {}, natural light, sharp focus, detailed, high quality',
        negative: `${NEGATIVE}, drawing, painting, sketch, cartoon`,
    },
    watercolour: {
        label: 'Watercolour',
        hint: 'Soft washes on paper',
        prompt: 'a watercolour painting of {}, soft washes, paper texture, delicate',
        negative: `${NEGATIVE}, photo`,
    },
    oil: {
        label: 'Oil painting',
        hint: 'Rich colour, brush strokes',
        prompt: 'an oil painting of {}, visible brush strokes, rich colours, canvas texture',
        negative: `${NEGATIVE}, photo`,
    },
    cartoon: {
        label: 'Cartoon',
        hint: 'Clean lines, flat colour',
        prompt: "a cartoon illustration of {}, children's book style, clean outlines, soft flat colours",
        negative: `${NEGATIVE}, photo, realistic, psychedelic, garish, busy pattern`,
    },
    render: {
        label: '3D',
        hint: 'Soft clay-like render',
        prompt: 'a 3d render of {}, soft studio lighting, smooth clay material, cute',
        negative: `${NEGATIVE}, photo, flat`,
    },
    pencil: {
        label: 'Pencil',
        hint: 'Shaded graphite drawing',
        prompt: 'a detailed pencil drawing of {}, graphite shading, paper',
        negative: `${NEGATIVE}, colour, photo`,
    },
};

export const FOLLOWS: Record<FollowId, { label: string; hint: string; strength: number }> = {
    close: { label: 'Close', hint: 'Keeps your shapes and colours', strength: 0.72 },
    balanced: { label: 'Balanced', hint: 'Keeps the layout, adds detail', strength: 0.85 },
    free: { label: 'Free', hint: 'Uses the drawing as a loose guide', strength: 0.94 },
};

/** Canvas shapes for a new drawing; an opened picture keeps its own. */
export const CANVAS_SHAPES = [
    { id: 'square', label: 'Square', width: 512, height: 512 },
    { id: 'landscape', label: 'Landscape', width: 576, height: 384 },
    { id: 'portrait', label: 'Portrait', width: 384, height: 576 },
] as const;

export const MAX_DESCRIPTION = 200;
