/**
 * AVIF and JPEG XL through jSquash's codecs, each in a worker served from this site (see
 * scripts/vendor-workers.mjs). Nothing is fetched until the person downloads the codec.
 */
import { assertDownloaded } from '@/lib/downloads';
import { enginePath } from '@/lib/engine-path';

export type CodecFormat = 'avif' | 'jxl';

export const codecFormat = (name: string): CodecFormat | null =>
    /\.avif$/i.test(name) ? 'avif' : /\.jxl$/i.test(name) ? 'jxl' : null;

interface Reply {
    id: number;
    bytes?: ArrayBuffer;
    pixels?: ArrayBuffer;
    width?: number;
    height?: number;
    error?: string;
    crashed?: boolean;
}

interface Job {
    resolve: (reply: Reply) => void;
    reject: (error: Error) => void;
}

interface Codec {
    worker: Worker;
    waiting: Map<number, Job>;
}

const codecs = new Map<CodecFormat, Codec>();
let nextId = 0;

/** A failed wasm module cannot be used again, so the next job starts a fresh worker. */
function discard(format: CodecFormat, message: string) {
    const codec = codecs.get(format);
    if (!codec) return;
    codecs.delete(format);
    codec.worker.terminate();
    for (const job of codec.waiting.values()) job.reject(new Error(message));
}

function getCodec(format: CodecFormat): Codec {
    const existing = codecs.get(format);
    if (existing) return existing;
    const worker = new Worker(enginePath(`/vendor/${format}/worker.js`), { type: 'module' });
    const codec: Codec = { worker, waiting: new Map() };
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        const job = codec.waiting.get(data.id);
        if (!job) return;
        codec.waiting.delete(data.id);
        if (data.error === undefined) job.resolve(data);
        else job.reject(new Error(data.error));
        if (data.crashed) discard(format, data.error ?? 'The codec stopped');
    };
    worker.onerror = () => discard(format, 'The codec failed to start');
    codecs.set(format, codec);
    return codec;
}

async function run(format: CodecFormat, job: object, transfer: ArrayBuffer): Promise<Reply> {
    await assertDownloaded(format);
    const codec = getCodec(format);
    const id = nextId++;
    return new Promise((resolve, reject) => {
        codec.waiting.set(id, { resolve, reject });
        codec.worker.postMessage({ ...job, id, format }, [transfer]);
    });
}

/**
 * The codec's quality for a slider position of 0.1 to 1. libavif's scale runs higher than WebP's: on an aerial
 * photo AVIF 82 matched the browser's WebP at 90% (SSIM 0.984 and 0.983), while AVIF 90 was 28% larger than it.
 */
export const codecQuality = (format: CodecFormat, quality: number) =>
    Math.max(1, Math.round(quality * 100) - (format === 'avif' ? 8 : 0));

/** `quality` is the slider position. The pixel buffer is transferred to the worker. */
export async function encodeWithCodec(format: CodecFormat, image: ImageData, quality: number): Promise<Blob> {
    const { width, height } = image;
    const pixels = image.data.buffer;
    const reply = await run(format, { pixels, width, height, quality: codecQuality(format, quality) }, pixels);
    if (!reply.bytes) throw new Error('Encoding failed');
    return new Blob([reply.bytes], { type: `image/${format}` });
}

/** For browsers that cannot open the file themselves: the first image of it, as a PNG. */
export async function decodeToPng(format: CodecFormat, file: Blob): Promise<Blob> {
    const bytes = await file.arrayBuffer();
    const reply = await run(format, { bytes }, bytes);
    if (!reply.pixels || !reply.width || !reply.height) throw new Error('This file could not be decoded');
    const canvas = document.createElement('canvas');
    canvas.width = reply.width;
    canvas.height = reply.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(reply.pixels), reply.width, reply.height), 0, 0);
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('This file could not be decoded');
    return png;
}
