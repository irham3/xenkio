import type { InferenceSession } from 'onnxruntime-web';
import { IMAGE_SIZE, MATH_MODELS, mathModelUrls, type MathModelId } from './models';
import { decodeTokens, loopStart, normalizeFormula } from './tokens';

const END_TOKEN = 2;
const MAX_TOKENS = 512;

export interface ReadRequest {
    model: MathModelId;
    /** Channel-first pixels of an IMAGE_SIZE square, from -1 to 1. */
    pixels: Float32Array;
}

export type ReadResponse = { tokens: number } | { latex: string } | { error: string };

interface Loaded {
    encoder: InferenceSession;
    decoder: InferenceSession;
    vocabulary: Record<string, number>;
}

const post = (message: ReadResponse) => self.postMessage(message);

async function file(url: string): Promise<Response> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response;
}

const loaded = new Map<MathModelId, Promise<Loaded>>();

async function load(model: MathModelId): Promise<Loaded> {
    const ort = await import('onnxruntime-web');
    // The same runtime files the other model tools use; the service worker keeps them for offline use.
    ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
    const urls = mathModelUrls(model);
    const session = async (url: string) =>
        ort.InferenceSession.create(new Uint8Array(await (await file(url)).arrayBuffer()), {
            executionProviders: ['wasm'],
            // Node placement notes are harmless but print as console errors.
            logSeverityLevel: 3,
        });
    const [encoder, decoder, tokenizer] = await Promise.all([
        session(urls.encoder),
        session(urls.decoder),
        file(urls.tokenizer).then((response) => response.json()),
    ]);
    return { encoder, decoder, vocabulary: tokenizer.model.vocab };
}

async function read({ model, pixels }: ReadRequest): Promise<string> {
    let ready = loaded.get(model);
    if (!ready) loaded.set(model, (ready = load(model)));
    // A failed load is tried again next time.
    ready.catch(() => loaded.delete(model));
    const { encoder, decoder, vocabulary } = await ready;
    const { Tensor } = await import('onnxruntime-web');

    const image = new Tensor('float32', pixels, [1, 3, IMAGE_SIZE, IMAGE_SIZE]);
    const hidden = (await encoder.run({ pixel_values: image })).last_hidden_state;

    const ids = [MATH_MODELS[model].startToken as number];
    while (ids.length < MAX_TOKENS) {
        const input = new Tensor(
            'int64',
            BigInt64Array.from(ids, (id) => BigInt(id)),
            [1, ids.length],
        );
        const { logits } = await decoder.run({ input_ids: input, encoder_hidden_states: hidden });
        const scores = logits.data as Float32Array;
        const size = logits.dims[2];
        const last = (ids.length - 1) * size;
        let best = 0;
        for (let token = 1; token < size; token++) if (scores[last + token] > scores[last + best]) best = token;
        if (best === END_TOKEN) break;
        ids.push(best);
        post({ tokens: ids.length - 1 });
        const keep = loopStart(ids);
        if (keep !== null) {
            ids.length = keep;
            break;
        }
    }
    return decodeTokens(vocabulary, ids.slice(1));
}

self.onmessage = async ({ data }: MessageEvent<ReadRequest>) => {
    try {
        post({ latex: normalizeFormula(await read(data)) });
    } catch (error) {
        console.error(error);
        post({ error: 'The formula could not be read. Download the model again and retry.' });
    }
};
