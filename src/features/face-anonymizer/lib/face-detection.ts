import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { whenCachingReady } from '@/lib/service-worker';
import { decodeYunet, nms, planTiles, rgbaToYunetTensor, YUNET_INPUT_SIZE, type Box } from './yunet';

// YuNet (OpenCV Zoo, MIT): 230 KB, finds small, tilted and partly turned faces that BlazeFace misses.
const MODEL_URL =
    'https://huggingface.co/opencv/face_detection_yunet/resolve/3cc26e7f1014a5ee5d74a42acee58bafc9d0a310/face_detection_yunet_2023mar.onnx';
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
            await whenCachingReady();
            const ort = await import('onnxruntime-web');
            ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
            const session = await ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] });
            return { session, Tensor: ort.Tensor };
        })();
        // Let a failed download be retried.
        sessionPromise.catch(() => {
            sessionPromise = null;
        });
    }
    return sessionPromise;
}

export async function detectFaces(image: HTMLImageElement): Promise<RawFace[]> {
    const { session, Tensor: OrtTensor } = await loadFaceDetector();
    const canvas = document.createElement('canvas');
    canvas.width = YUNET_INPUT_SIZE;
    canvas.height = YUNET_INPUT_SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not create canvas context');

    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const found: Box[] = [];

    for (const tile of planTiles(width, height)) {
        const scale = YUNET_INPUT_SIZE / tile.size;
        const sw = Math.min(tile.size, width - tile.x);
        const sh = Math.min(tile.size, height - tile.y);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, YUNET_INPUT_SIZE, YUNET_INPUT_SIZE);
        ctx.drawImage(image, tile.x, tile.y, sw, sh, 0, 0, sw * scale, sh * scale);

        const pixels = ctx.getImageData(0, 0, YUNET_INPUT_SIZE, YUNET_INPUT_SIZE).data;
        const input = new OrtTensor('float32', rgbaToYunetTensor(pixels), [1, 3, YUNET_INPUT_SIZE, YUNET_INPUT_SIZE]);
        const outputs = await session.run({ [session.inputNames[0]]: input });

        for (const box of decodeYunet(outputs, SCORE_THRESHOLD)) {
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
