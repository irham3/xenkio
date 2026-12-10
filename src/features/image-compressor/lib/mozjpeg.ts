/** MozJPEG runs in a worker served from this site (see scripts/vendor-workers.mjs), so it also works offline. */
import { downloads } from '@/lib/downloads';
import { enginePath } from '@/lib/engine-path';

const WORKER_URL = enginePath('/vendor/mozjpeg/worker.js');

interface Reply {
    id: number;
    bytes?: ArrayBuffer;
    error?: string;
}

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, { resolve: (bytes: ArrayBuffer) => void; reject: (error: Error) => void }>();

function getWorker(): Worker {
    if (worker) return worker;
    const created = new Worker(WORKER_URL, { type: 'module' });
    created.onmessage = ({ data }: MessageEvent<Reply>) => {
        const job = waiting.get(data.id);
        if (!job) return;
        waiting.delete(data.id);
        if (data.bytes) job.resolve(data.bytes);
        else job.reject(new Error(data.error ?? 'MozJPEG failed'));
    };
    created.onerror = () => {
        for (const job of waiting.values()) job.reject(new Error('MozJPEG worker failed to start'));
        waiting.clear();
        worker?.terminate();
        worker = null;
    };
    worker = created;
    return created;
}

/**
 * The browser's JPEG encoder at quality q, against MozJPEG at the same file quality: on four real photos
 * MozJPEG was 9 to 41% smaller at equal PSNR between q 0.6 and 0.9. This maps the slider to MozJPEG's scale
 * so the picture quality (PSNR) matches the browser's at the same slider position.
 */
export const mozQuality = (quality: number) => Math.min(100, Math.max(1, Math.round(90 * quality + 10)));

/** Longest side to draw at: never upscales, and 0 or less means no limit. */
export function fitSide(width: number, height: number, maxSide: number): { width: number; height: number } {
    const longest = Math.max(width, height);
    if (!(maxSide > 0) || longest <= maxSide) return { width, height };
    const scale = maxSide / longest;
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

async function encodeInBrowser(pixels: ArrayBuffer, width: number, height: number, quality: number) {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    return blob.arrayBuffer();
}

/**
 * Encodes opaque RGBA pixels as JPEG bytes: MozJPEG when it is downloaded (the buffer is transferred to its
 * worker), the browser's encoder otherwise.
 */
export async function encodeMozjpegPixels(pixels: ArrayBuffer, width: number, height: number, quality: number) {
    if (!(await downloads.isDownloaded('mozjpeg'))) return encodeInBrowser(pixels, width, height, quality);
    const id = nextId++;
    return new Promise<ArrayBuffer>((resolve, reject) => {
        waiting.set(id, { resolve, reject });
        getWorker().postMessage({ id, pixels, width, height, quality: mozQuality(quality) }, [pixels]);
    });
}

/** Encodes any image the browser can read as a JPEG file of at most `maxSide` pixels on the long side. */
export async function encodeMozjpeg(file: File, maxSide: number, quality: number): Promise<File> {
    const bitmap = await createImageBitmap(file);
    try {
        const { width, height } = fitSide(bitmap.width, bitmap.height, maxSide);
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas is not available in this browser.');
        ctx.fillStyle = '#ffffff'; // JPEG has no transparency
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(bitmap, 0, 0, width, height);
        const bytes = await encodeMozjpegPixels(
            ctx.getImageData(0, 0, width, height).data.buffer,
            width,
            height,
            quality,
        );
        return new File([bytes], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
    } finally {
        bitmap.close();
    }
}
