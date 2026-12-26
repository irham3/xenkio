import { BG_MODELS } from '@/features/background-remover/constants';
import { cleanEdges } from '@/features/background-remover/lib/clean-edges';
import { MAX_SIDE } from '@/features/background-remover/lib/fit-size';
import { loadSharp, loadTransformers, MODEL_OPTIONS, once } from './extras';

export type ImageFormat = 'jpeg' | 'png' | 'webp' | 'avif';

export interface ConvertImageOptions {
    /** Leave out to keep the format, or to get PNG from one that cannot be written. */
    format?: ImageFormat;
    /** Largest width in pixels. The shape is kept, and a smaller image is not enlarged. */
    width?: number;
    /** Largest height in pixels. */
    height?: number;
    /** 1 to 100. Leave out for a good balance. */
    quality?: number;
}

export interface ConvertedImage {
    data: Uint8Array;
    format: ImageFormat;
    width: number;
    height: number;
}

export interface RemoveBackgroundOptions {
    /** Hex colour such as "#ffffff" to put behind the subject. Leave out for a transparent image. */
    color?: string;
    /** "accurate" downloads 115 MB and takes some seconds; "fast" downloads 44 MB and is best with people. */
    model?: 'accurate' | 'fast';
}

const REMOVERS = {
    // MIT licence. The site runs a copy made for graphics cards; this one is for the processor.
    accurate: {
        repo: 'onnx-community/BiRefNet_lite-ONNX',
        revision: 'de15b22ba131738a16dff04aab8bdf8dc32e3ac1',
        dtype: 'fp16',
    },
    fast: { repo: BG_MODELS.standard.repo, revision: BG_MODELS.standard.revision, dtype: 'q8' },
} as const;

const FORMATS: ImageFormat[] = ['jpeg', 'png', 'webp', 'avif'];

const imageError = (cause: unknown) =>
    new Error('The image could not be read. It is damaged or not an image.', { cause });

/** Resizes, converts or compresses an image. Location and camera details are left out of the result. */
export async function convertImage(image: Uint8Array, options: ConvertImageOptions = {}): Promise<ConvertedImage> {
    const sharp = await loadSharp();
    const source = sharp(image);
    const { format: original } = await source.metadata().catch((error: unknown) => {
        throw imageError(error);
    });
    const { width, height, quality, format = FORMATS.find((name) => name === original) ?? 'png' } = options;
    const { data, info } = await source
        // Photos from a phone are often stored sideways with a note to turn them.
        .rotate()
        .resize({ width, height, fit: 'inside', withoutEnlargement: true })
        .toFormat(format, quality === undefined ? {} : { quality })
        .toBuffer({ resolveWithObject: true });
    return { data: new Uint8Array(data), format, width: info.width, height: info.height };
}

const loadRemover = once(async (model: keyof typeof REMOVERS) => {
    const { pipeline, RawImage } = await loadTransformers();
    const { repo, revision, dtype } = REMOVERS[model];
    const segment = await pipeline('background-removal', repo, { ...MODEL_OPTIONS, revision, dtype });
    return async (pixels: Uint8Array, width: number, height: number) => {
        // The types promise a list, but one image comes back on its own.
        const [cutout] = [await segment(new RawImage(new Uint8ClampedArray(pixels), width, height, 3))].flat();
        return cutout;
    };
});

/** Cuts out the subject of a photo and returns a PNG. The first use downloads the model. */
export async function removeBackground(
    image: Uint8Array,
    { color, model = 'accurate' }: RemoveBackgroundOptions = {},
): Promise<Uint8Array> {
    if (color !== undefined && !/^#[0-9a-f]{6}$/i.test(color)) {
        throw new Error('Give the colour as six hex digits, such as #ffffff.');
    }
    const [sharp, remove] = await Promise.all([loadSharp(), loadRemover(model)]);
    const { data, info } = await sharp(image)
        .rotate()
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        // Grey, so that neither a white nor a black subject disappears into it.
        .flatten({ background: '#808080' })
        .toColourspace('srgb')
        .raw()
        .toBuffer({ resolveWithObject: true })
        .catch((error: unknown) => {
            throw imageError(error);
        });
    const cutout = await remove(data, info.width, info.height);
    // The model only sets the transparency; the edge still holds the old background's colour.
    cleanEdges(cutout);
    const result = sharp(cutout.data, { raw: { width: cutout.width, height: cutout.height, channels: 4 } });
    return new Uint8Array(await (color ? result.flatten({ background: color }) : result).png().toBuffer());
}
