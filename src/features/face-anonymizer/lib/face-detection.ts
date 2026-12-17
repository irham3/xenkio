import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { assertDownloaded } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { YUNET_URL } from './model';
import { decodeYunet, nms, planTiles, rgbaToYunetTensor, YUNET_INPUT_SIZE, type Box } from './yunet';

const SCORE_THRESHOLD = 0.6;
const NMS_THRESHOLD = 0.3;

export interface RawFace {
    topLeft: [number, number];
    bottomRight: [number, number];
    probability: number;
}

let sessionPromise: Promise<{ session: InferenceSession; Tensor: typeof Tensor }> | null = null;

export function loadFaceDetector() {
    if (!sessionPromise) {
        sessionPromise = (async () => {
            await assertDownloaded('face');
            await whenCachingReady();
            const ort = await import('onnxruntime-web');
            ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
            const session = await ort.InferenceSession.create(YUNET_URL, { executionProviders: ['wasm'] });
            return { session, Tensor: ort.Tensor };
        })();
        // Let a failed download be retried.
        sessionPromise.catch(() => {
            sessionPromise = null;
        });
    }
    return sessionPromise;
}

let scanner: CanvasRenderingContext2D | null = null;

function createScanner(): CanvasRenderingContext2D {
    const canvas = document.createElement('canvas');
    canvas.width = YUNET_INPUT_SIZE;
    canvas.height = YUNET_INPUT_SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not create canvas context');
    return ctx;
}

export async function detectFaces(
    image: CanvasImageSource,
    width: number,
    height: number,
    scoreThreshold = SCORE_THRESHOLD,
    maxTiles?: number,
): Promise<RawFace[]> {
    const { session, Tensor: OrtTensor } = await loadFaceDetector();
    const ctx = (scanner ??= createScanner());

    const found: Box[] = [];

    for (const tile of planTiles(width, height, maxTiles)) {
        const scale = YUNET_INPUT_SIZE / tile.size;
        const sw = Math.min(tile.size, width - tile.x);
        const sh = Math.min(tile.size, height - tile.y);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, YUNET_INPUT_SIZE, YUNET_INPUT_SIZE);
        ctx.drawImage(image, tile.x, tile.y, sw, sh, 0, 0, sw * scale, sh * scale);

        const pixels = ctx.getImageData(0, 0, YUNET_INPUT_SIZE, YUNET_INPUT_SIZE).data;
        const input = new OrtTensor('float32', rgbaToYunetTensor(pixels), [1, 3, YUNET_INPUT_SIZE, YUNET_INPUT_SIZE]);
        const outputs = await session.run({ [session.inputNames[0]]: input });

        for (const box of decodeYunet(outputs, scoreThreshold)) {
            found.push({
                x: box.x / scale + tile.x,
                y: box.y / scale + tile.y,
                width: box.width / scale,
                height: box.height / scale,
                score: box.score,
            });
        }
    }

    return nms(found, NMS_THRESHOLD).map((box) => ({
        topLeft: [Math.max(0, box.x), Math.max(0, box.y)],
        bottomRight: [Math.min(width, box.x + box.width), Math.min(height, box.y + box.height)],
        probability: box.score,
    }));
}
