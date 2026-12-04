import type { TranscriptChunk, WhisperRequest, WhisperResponse } from '../types';
import { WHISPER_MODEL, WHISPER_SAMPLE_RATE } from '../constants';
import { segmentBounds } from './segments';

type Transcribe = (audio: Float32Array, language: string) => Promise<{ text: string; chunks: TranscriptChunk[] }>;

let transcriber: Promise<Transcribe> | null = null;

function post(message: WhisperResponse) {
    self.postMessage(message);
}

// Minimal WebGPU surface; the project does not ship @webgpu/types.
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<object | null> };
}

async function hasWebGpu(): Promise<boolean> {
    const nav: typeof navigator & GpuNavigator = navigator;
    if (!nav.gpu) return false;
    try {
        return Boolean(await nav.gpu.requestAdapter());
    } catch {
        return false;
    }
}

async function load(): Promise<Transcribe> {
    const { pipeline, env } = await import('@huggingface/transformers');
    env.allowLocalModels = false;
    // The service worker already saves every download for offline use; a second copy would double the storage.
    env.useBrowserCache = false;

    const gpu = await hasWebGpu();
    const asr = await pipeline('automatic-speech-recognition', WHISPER_MODEL, {
        device: gpu ? 'webgpu' : 'wasm',
        // fp32 encoder + 4-bit decoder is the recommended WebGPU mix; 8-bit is fastest on CPU.
        dtype: gpu ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8',
        progress_callback: (info) => {
            if (info.status === 'progress' && info.file.endsWith('.onnx')) {
                post({ type: 'progress', file: info.file, loaded: info.loaded, total: info.total });
            }
        },
    });
    post({ type: 'ready', device: gpu ? 'webgpu' : 'wasm' });

    return async (audio, language) => {
        // One minute at a time, so the page can show progress and a long file never sits in one inference.
        const bounds = segmentBounds(audio, WHISPER_SAMPLE_RATE);
        const total = bounds.length - 1;
        const texts: string[] = [];
        const chunks: TranscriptChunk[] = [];
        for (let i = 0; i < total; i++) {
            post({ type: 'transcribing', done: i, total });
            const offset = bounds[i] / WHISPER_SAMPLE_RATE;
            const output = await asr(audio.subarray(bounds[i], bounds[i + 1]), {
                language,
                task: 'transcribe',
                chunk_length_s: 30,
                stride_length_s: 5,
                return_timestamps: true,
            });
            const result = Array.isArray(output) ? output[0] : output;
            texts.push(result.text.trim());
            for (const chunk of result.chunks ?? []) {
                chunks.push({
                    start: offset + chunk.timestamp[0],
                    end: offset + (chunk.timestamp[1] ?? chunk.timestamp[0]),
                    text: chunk.text.trim(),
                });
            }
        }
        return { text: texts.filter(Boolean).join(' '), chunks };
    };
}

function getTranscriber(): Promise<Transcribe> {
    if (!transcriber) {
        transcriber = load();
        transcriber.catch(() => { transcriber = null; });
    }
    return transcriber;
}

self.addEventListener('message', async (event: MessageEvent<WhisperRequest>) => {
    const request = event.data;
    try {
        const transcribe = await getTranscriber();
        if (request.type === 'transcribe') {
            post({ type: 'result', ...(await transcribe(request.audio, request.language)) });
        }
    } catch (error) {
        post({ type: 'error', error: error instanceof Error ? error.message : 'Transcription failed' });
    }
});
