/// <reference lib="webworker" />
import type { RawImage, Tensor } from '@huggingface/transformers';
import { boxFit, clipToBox, type Box, type Point } from './mask';
import { CUT_MODELS, type CutModelId } from './models';

export type SamRequest = { id: number } & (
    | { type: 'encode'; model: CutModelId; device: 'webgpu' | 'wasm'; image: ImageData }
    | { type: 'decode'; points: Point[]; box: Box | null }
);

export type SamResponse = { id: number; ms: number } & (
    { type: 'encoded' } | { type: 'mask'; mask: Uint8Array } | { type: 'error'; error: string }
);

type Decode = (points: Point[], box: Box | null) => Promise<Uint8Array>;

async function load(model: CutModelId, device: 'webgpu' | 'wasm') {
    const transformers = await import('@huggingface/transformers');
    transformers.env.allowLocalModels = false;
    // The service worker already saves every download for offline use.
    transformers.env.useBrowserCache = false;
    const { repo, revision } = CUT_MODELS[model];
    const [sam, processor] = await Promise.all([
        transformers.SamModel.from_pretrained(repo, {
            revision,
            device,
            dtype: device === 'webgpu' ? 'fp16' : 'q8',
            session_options: { logSeverityLevel: 3 },
        }),
        transformers.AutoProcessor.from_pretrained(repo, { revision }),
    ]);
    // The loaders are typed by their base classes
    if (!(sam instanceof transformers.SamModel) || !(processor instanceof transformers.SamProcessor)) {
        throw new Error('This is not a Segment Anything model.');
    }

    return async (image: RawImage): Promise<Decode> => {
        const inputs = await processor(image);
        const embeddings = await sam.get_image_embeddings(inputs);
        const [height, width] = inputs.original_sizes[0];
        const [shownHeight, shownWidth] = inputs.reshaped_input_sizes[0];

        return async (points, box) => {
            // The decoder takes points only: a box is a click in its middle, and then the best fitting mask
            const all = box ? [{ x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2, keep: true }, ...points] : points;
            const at = all.flatMap(({ x, y }) => [(x * shownWidth) / width, (y * shownHeight) / height]);
            const output = await sam({
                ...embeddings,
                input_points: new transformers.Tensor('float32', Float32Array.from(at), [1, 1, all.length, 2]),
                input_labels: new transformers.Tensor(
                    'int64',
                    BigInt64Array.from(all, (point) => (point.keep ? 1n : 0n)),
                    [1, 1, all.length],
                ),
            });
            const masks = (await processor.post_process_masks(
                output.pred_masks,
                inputs.original_sizes,
                inputs.reshaped_input_sizes,
            )) as Tensor[];
            const data = masks[0].data as Uint8Array;
            const scores = Array.from(output.iou_scores.data as Float32Array);
            const candidates = scores.map((_, i) => data.slice(i * width * height, (i + 1) * width * height));
            const rank = candidates.map((mask, i) => (box ? boxFit(mask, width, box) : 0) + scores[i]);
            const best = candidates[rank.indexOf(Math.max(...rank))];
            if (box) clipToBox(best, width, box);
            return best;
        };
    };
}

let loaded: { key: string; encode: ReturnType<typeof load> } | null = null;
let decode: Decode | null = null;
/** One request at a time: the sessions cannot run two at once. */
let queue: Promise<void> = Promise.resolve();

async function handle(request: SamRequest) {
    const { id } = request;
    try {
        if (request.type === 'encode') {
            decode = null;
            const key = `${request.model} ${request.device}`;
            if (loaded?.key !== key) loaded = { key, encode: load(request.model, request.device) };
            const encode = await loaded.encode;
            const { RawImage } = await import('@huggingface/transformers');
            const { data, width, height } = request.image;
            const began = performance.now();
            decode = await encode(new RawImage(data, width, height, 4).rgb());
            self.postMessage({ id, type: 'encoded', ms: performance.now() - began } satisfies SamResponse);
        } else {
            if (!decode) throw new Error('The photo is not ready yet.');
            const began = performance.now();
            const mask = await decode(request.points, request.box);
            const reply: SamResponse = { id, type: 'mask', mask, ms: performance.now() - began };
            self.postMessage(reply, [mask.buffer]);
        }
    } catch (error) {
        loaded = null;
        const message = error instanceof Error ? error.message : String(error);
        self.postMessage({ id, type: 'error', error: message, ms: 0 } satisfies SamResponse);
    }
}

self.onmessage = ({ data }: MessageEvent<SamRequest>) => {
    queue = queue.then(() => handle(data));
};
