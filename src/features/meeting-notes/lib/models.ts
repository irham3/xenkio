import { WHISPER_MODELS } from '@/features/speech-to-text/constants';
import type { BuiltinAvailability } from './builtin-ai';

export type ModelDtype = 'fp32' | 'q4' | 'q4f16' | 'q8' | Record<string, 'fp32' | 'q4' | 'q8'>;

export interface ModelSpec {
    kind: 'asr' | 'speaker' | 'llm';
    repo: string;
    device: 'webgpu' | 'wasm';
    dtype: ModelDtype;
}

export interface GpuSupport {
    webgpu: boolean;
    f16: boolean;
}

export interface ModelOption {
    id: string;
    label: string;
    detail: string;
    /** False when this device cannot run it. */
    supported: boolean;
    /** Why not, where the usual reason (no WebGPU) would be wrong. */
    unsupportedReason?: string;
    spec: ModelSpec;
    /** Its entry in the download catalogue (src/lib/downloads/catalog.ts). */
    downloadId: string;
}

/** The speech models other tools do not use; the catalogue lists their files. */
export const MEETING_REPOS = {
    turbo: 'onnx-community/whisper-large-v3-turbo',
    voice: 'onnx-community/wespeaker-voxceleb-resnet34-LM',
    qwen: 'onnx-community/Qwen3-0.6B-ONNX',
    gemma: 'onnx-community/gemma-3-1b-it-ONNX',
    qwenLarge: 'onnx-community/Qwen3-4B-Instruct-2507-ONNX',
};

function whisper(
    id: string,
    label: string,
    detail: string,
    repo: string,
    downloadId: string,
    gpu: GpuSupport,
): ModelOption {
    const large = id.startsWith('large');
    const dtype: ModelDtype = !gpu.webgpu ? 'q8' : { encoder_model: large ? 'q4' : 'fp32', decoder_model_merged: 'q4' };
    return {
        id,
        label,
        detail,
        supported: !large || gpu.webgpu,
        spec: { kind: 'asr', repo, device: gpu.webgpu ? 'webgpu' : 'wasm', dtype },
        downloadId,
    };
}

// The first two are the models Speech to Text uses, so one download serves both tools.
export function speechModels(gpu: GpuSupport): ModelOption[] {
    const { fast, accurate } = WHISPER_MODELS;
    return [
        whisper('base', 'Fast', 'Quick on most devices. Misses more words.', fast.repo, 'whisper-fast', gpu),
        whisper(
            'small',
            'Accurate',
            'Good for clear speech close to the microphone.',
            accurate.repo,
            'whisper-accurate',
            gpu,
        ),
        whisper(
            'large-v3-turbo',
            'Most accurate',
            'Best for Indonesian and distant voices. Needs a recent GPU.',
            MEETING_REPOS.turbo,
            'whisper-turbo',
            gpu,
        ),
    ];
}

export function speakerModel(): ModelOption {
    return {
        id: 'speaker',
        label: 'Voice matching',
        detail: 'Groups sentences by who is speaking.',
        supported: true,
        spec: { kind: 'speaker', repo: MEETING_REPOS.voice, device: 'wasm', dtype: 'fp32' },
        downloadId: 'voice',
    };
}

export function summaryModels(gpu: GpuSupport): ModelOption[] {
    return [
        {
            id: 'qwen3-0.6b',
            label: 'Light',
            detail: 'A rough draft that often gets details wrong. Check every line.',
            supported: gpu.webgpu,
            spec: { kind: 'llm', repo: MEETING_REPOS.qwen, device: 'webgpu', dtype: gpu.f16 ? 'q4f16' : 'q4' },
            downloadId: 'notes-qwen',
        },
        {
            id: 'gemma3-1b',
            label: 'Balanced',
            detail: 'Better Indonesian, but needs plenty of memory.',
            supported: gpu.webgpu,
            spec: { kind: 'llm', repo: MEETING_REPOS.gemma, device: 'webgpu', dtype: 'q4' },
            downloadId: 'notes-gemma',
        },
        {
            id: 'qwen3-4b',
            label: 'Best',
            detail: 'The most reliable notes. Needs a recent GPU and a lot of memory.',
            // Its 16-bit weights are the only build small enough for a browser tab.
            supported: gpu.webgpu && gpu.f16,
            unsupportedReason: gpu.webgpu ? 'This GPU lacks the 16-bit support it needs.' : undefined,
            spec: { kind: 'llm', repo: MEETING_REPOS.qwenLarge, device: 'webgpu', dtype: 'q4f16' },
            downloadId: 'notes-qwen-large',
        },
    ];
}

/** The models a run loads: recording needs the live and final ones, an opened file only one of them. */
export function requiredModels(
    run: { live: ModelOption | null; final: ModelOption | null; separateSpeakers: boolean },
    source: 'record' | 'file',
): ModelOption[] {
    const speech = source === 'record' ? [run.live, run.final] : [run.final ?? run.live];
    const needed = [...speech, run.separateSpeakers ? speakerModel() : null];
    return [...new Map(needed.flatMap((model) => (model ? [[model.downloadId, model]] : []))).values()];
}

/** The choices for notes that are not a model this site downloads. */
export function otherNoteWriters(builtin: BuiltinAvailability | 'checking') {
    const chrome = {
        value: 'builtin',
        label: 'Chrome built-in AI',
        detail:
            builtin === 'available'
                ? 'Gemini Nano, already in this browser.'
                : 'Gemini Nano. Chrome downloads it first.',
    };
    const offered = builtin !== 'unavailable' && builtin !== 'checking';
    return [...(offered ? [chrome] : []), { value: 'ollama', label: 'Ollama on this computer' }];
}
