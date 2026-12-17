import type { FixId } from './types';

export interface Fix {
    label: string;
    /** What it is for, shown under the choice. */
    hint: string;
    url: string;
    bytes: number;
    /** Pixels on a side of the window the model works on. */
    window: number;
    /** The id of the download that holds the model. */
    downloadId: string;
}

// NAFNet (megvii-research/NAFNet, MIT), each file pinned to the commit whose card states MIT.
// Blur: width 64, exported to ONNX from the published weights by kurzemnieks. Width 32 exports were tried and left
// out: one produced garbage on many photos, the other barely sharpened.
// Noise: width 32, exported by mlboydaisuke from litert-community's LiteRT build. It takes a fixed 256 × 256 window.
const DEBLUR_BASE =
    'https://huggingface.co/kurzemnieks/nafnet-gopro-onnx/resolve/9ddf8caa4837053be3fe86a5c282d64f12aaaab0';
const DENOISE_BASE =
    'https://huggingface.co/mlboydaisuke/NAFNet-SIDD-width32-OpenVINO/resolve/ccea65867e9e54460335054c81eea25524edac4d';

export const FIXES: Record<FixId, Fix> = {
    deblur: {
        label: 'Blur',
        hint: 'Shaky hands or a slow shutter. Sharpens streaked edges; cannot bring back what is out of focus',
        url: `${DEBLUR_BASE}/nafnet_gopro_width64.onnx`,
        bytes: 272_006_531,
        // The window the published weights were evaluated on.
        window: 384,
        downloadId: 'photo-fix-deblur',
    },
    denoise: {
        label: 'Noise and grain',
        hint: 'Speckle from low light or a high ISO. Smooths it and keeps edges',
        url: `${DENOISE_BASE}/nafnet_sidd_width32_fp16.onnx`,
        bytes: 123_972_868,
        window: 256,
        downloadId: 'photo-fix-denoise',
    },
};

/** The order the choices are shown in. */
export const FIX_CHOICES: FixId[] = ['deblur', 'denoise'];

/** Noise goes first: the deblurring model was trained on clean pictures and would sharpen the grain. */
export const FIX_ORDER: FixId[] = ['denoise', 'deblur'];

export const TILE_MARGIN = 16;
export const TILE_BLEND = 16;

/** The finished picture may hold at most this many pixels, so the browser does not run out of memory. */
export const MAX_PIXELS = 40_000_000;
