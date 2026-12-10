export type ModelDtype = 'fp32' | 'q4' | 'q4f16' | 'q8' | Record<string, 'fp32' | 'q4' | 'q8'>;

export interface ModelSpec {
    kind: 'asr' | 'speaker' | 'llm';
    repo: string;
    device: 'webgpu' | 'wasm';
    dtype: ModelDtype;
    /** Its entry in the download catalogue, which lists the files it loads. */
    download: string;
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
    spec: ModelSpec;
}

function whisper(id: string, download: string, label: string, detail: string, gpu: GpuSupport): ModelOption {
    const repo = `onnx-community/whisper-${id}`;
    const large = id.startsWith('large');
    const dtype: ModelDtype = !gpu.webgpu ? 'q8' : { encoder_model: large ? 'q4' : 'fp32', decoder_model_merged: 'q4' };
    return {
        id,
        label,
        detail,
        supported: !large || gpu.webgpu,
        spec: { kind: 'asr', repo, device: gpu.webgpu ? 'webgpu' : 'wasm', dtype, download },
    };
}

export function speechModels(gpu: GpuSupport): ModelOption[] {
    return [
        whisper('base', 'whisper-fast', 'Fast', 'Quick on most devices. Misses more words.', gpu),
        whisper(
            'small',
            'whisper-accurate',
            'Accurate',
            'Good for Indonesian and mixed-language talk on a laptop.',
            gpu,
        ),
        whisper('large-v3-turbo', 'whisper-turbo', 'Most accurate', 'Needs a recent GPU and plenty of memory.', gpu),
    ];
}

export const VOICE_MODEL: ModelSpec = {
    kind: 'speaker',
    repo: 'onnx-community/wespeaker-voxceleb-resnet34-LM',
    device: 'wasm',
    dtype: 'fp32',
    download: 'voice',
};

function llm(
    id: string,
    download: string,
    label: string,
    detail: string,
    repo: string,
    gpu: GpuSupport,
    dtype: 'q4' | 'q4f16',
): ModelOption {
    return {
        id,
        label,
        detail,
        supported: gpu.webgpu,
        spec: { kind: 'llm', repo, device: 'webgpu', dtype, download },
    };
}

export function summaryModels(gpu: GpuSupport): ModelOption[] {
    return [
        llm(
            'qwen3-0.6b',
            'notes-qwen3',
            'Light',
            'Short, rough notes. Check them carefully.',
            'onnx-community/Qwen3-0.6B-ONNX',
            gpu,
            gpu.f16 ? 'q4f16' : 'q4',
        ),
        llm(
            'gemma3-1b',
            'notes-gemma3',
            'Balanced',
            'Better Indonesian, but needs plenty of memory.',
            'onnx-community/gemma-3-1b-it-ONNX',
            gpu,
            'q4',
        ),
    ];
}
