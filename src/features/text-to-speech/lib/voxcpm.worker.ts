/// <reference lib="webworker" />
// The newer runtime the music remover uses: it runs 4-bit weights on WebGPU.
import * as ort from 'onnxruntime-web-next/webgpu';
import type { PreTrainedTokenizer } from '@huggingface/transformers';
import { VOXCPM, VOXCPM_REPO, VOXCPM_REVISION, VOXCPM_VOICES, type VoxRequest, type VoxResponse } from '../voxcpm';
import { splitChineseTokens, VOX_SAMPLE_RATE, VoxSpeaker, type VoxGraphs } from './voxcpm-core';

interface Engine {
    speaker: VoxSpeaker;
    tokenizer: PreTrainedTokenizer;
    chineseSplit: Map<number, number[]>;
}

const post = (message: VoxResponse, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

/** A model file. The download catalogue saved it, so the service worker serves it from the browser. */
async function fetchFile(file: string): Promise<Uint8Array> {
    const response = await fetch(`https://huggingface.co/${VOXCPM_REPO}/resolve/${VOXCPM_REVISION}/${file}`);
    if (!response.ok) throw new Error(`Could not load the model (${response.status}).`);
    return new Uint8Array(await response.arrayBuffer());
}

/** Tokens that are only Chinese characters are split into single characters, as in the model's training. */
function chineseSplits(tokenizer: PreTrainedTokenizer): Map<number, number[]> {
    const ids = tokenizer.model.tokens_to_ids;
    const cjk = /^[㐀-䶿一-鿿豈-﫿]$/u;
    const split = new Map<number, number[]>();
    for (const [token, id] of ids) {
        const letters = Array.from(token.replaceAll('▁', ''));
        if (letters.length < 2 || !letters.every((letter) => cjk.test(letter))) continue;
        const singles = letters.map((letter) => ids.get(letter));
        if (singles.every((single): single is number => single !== undefined)) split.set(id, singles);
    }
    return split;
}

async function load(): Promise<Engine> {
    // The runtime files the download catalogue saved; the service worker keeps them for offline use.
    ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`;
    ort.env.wasm.numThreads = 1;

    const names = Object.keys(VOXCPM.graphs) as (keyof typeof VOXCPM.graphs)[];
    const graphs: Partial<VoxGraphs> = {};
    // One at a time: each file is copied to the graphics chip and then let go, so memory never holds them all.
    for (const [index, name] of names.entries()) {
        post({ type: 'status', text: `Loading the voice model, part ${index + 1} of ${names.length}…` });
        const bytes = await fetchFile(VOXCPM.graphs[name][0]);
        graphs[name] = await ort.InferenceSession.create(bytes, {
            executionProviders: ['webgpu'],
            logSeverityLevel: 3,
        });
    }

    post({ type: 'status', text: 'Loading the text reader…' });
    const [{ AutoTokenizer, env }] = await Promise.all([import('@huggingface/transformers')]);
    env.allowLocalModels = false;
    // The service worker already saves every download for offline use; a second copy would double the storage.
    env.useBrowserCache = false;
    const tokenizer = await AutoTokenizer.from_pretrained(VOXCPM_REPO, { revision: VOXCPM_REVISION });

    const speaker = new VoxSpeaker(graphs as VoxGraphs, {
        floats: (data, dims) => new ort.Tensor('float32', data, dims),
        ints: (data, dims) => new ort.Tensor('int64', data, dims),
    });
    return { speaker, tokenizer, chineseSplit: chineseSplits(tokenizer) };
}

let engine: Promise<Engine> | null = null;
/** The request being worked on; a newer request, or a stop, makes the older one end quietly. */
let current = 0;

async function run(data: VoxRequest, ticket: number) {
    const cancelled = () => current !== ticket;
    try {
        const { speaker, tokenizer, chineseSplit } = await (engine ??= load());
        const { prompt } = VOXCPM_VOICES[data.voice];
        for (const [index, chunk] of data.chunks.entries()) {
            if (cancelled()) return;
            post({ type: 'status', text: `Making speech, part ${index + 1} of ${data.chunks.length}…` });
            const ids = splitChineseTokens(
                tokenizer.encode(prompt + chunk, { add_special_tokens: false }),
                chineseSplit,
            );
            const samples = await speaker.speak(ids, data.seed + index, cancelled);
            if (!samples || cancelled()) return;
            post({ type: 'audio', samples, rate: VOX_SAMPLE_RATE }, [samples.buffer]);
        }
        if (!cancelled()) post({ type: 'done' });
    } catch (error) {
        engine = null;
        if (!cancelled()) post({ type: 'error', error: error instanceof Error ? error.message : String(error) });
    }
}

self.onmessage = ({ data }: MessageEvent<VoxRequest | { type: 'stop' }>) => {
    current += 1;
    if ('chunks' in data) void run(data, current);
};
