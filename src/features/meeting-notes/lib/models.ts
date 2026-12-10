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
    /** Download size in MB for this device. */
    size: number;
    /** False when this device cannot run it. */
    supported: boolean;
    spec: ModelSpec;
    /** One weight file; if it is in the browser cache the model counts as saved. */
    probe: string;
}

const probeUrl = (repo: string, file: string) => `https://huggingface.co/${repo}/resolve/main/onnx/${file}`;

function whisper(id: string, label: string, detail: string, gpu: GpuSupport, size: [number, number]): ModelOption {
    const repo = `onnx-community/whisper-${id}`;
    const large = id.startsWith('large');
    const dtype: ModelDtype = !gpu.webgpu ? 'q8' : { encoder_model: large ? 'q4' : 'fp32', decoder_model_merged: 'q4' };
    const encoder = !gpu.webgpu
        ? 'encoder_model_quantized.onnx'
        : large
          ? 'encoder_model_q4.onnx'
          : 'encoder_model.onnx';
    return {
        id,
        label,
        detail,
        size: gpu.webgpu ? size[0] : size[1],
        supported: !large || gpu.webgpu,
        spec: { kind: 'asr', repo, device: gpu.webgpu ? 'webgpu' : 'wasm', dtype },
        probe: probeUrl(repo, encoder),
    };
}

export function speechModels(gpu: GpuSupport): ModelOption[] {
    return [
        whisper('base', 'Light', 'Quick on most devices. Misses more words.', gpu, [195, 75]),
        whisper('small', 'Balanced', 'Good for Indonesian and mixed-language talk on a laptop.', gpu, [560, 240]),
        whisper('large-v3-turbo', 'Most accurate', 'Needs a recent GPU and plenty of memory.', gpu, [725, 725]),
    ];
}

export function speakerModel(): ModelOption {
    const repo = 'onnx-community/wespeaker-voxceleb-resnet34-LM';
    return {
        id: 'speaker',
        label: 'Voice matching',
        detail: 'Groups sentences by who is speaking.',
        size: 26,
        supported: true,
        spec: { kind: 'speaker', repo, device: 'wasm', dtype: 'fp32' },
        probe: probeUrl(repo, 'model.onnx'),
    };
}

function llm(
    id: string,
    label: string,
    detail: string,
    repo: string,
    gpu: GpuSupport,
    dtype: 'q4' | 'q4f16',
    size: number,
): ModelOption {
    const file = dtype === 'q4' ? 'model_q4.onnx' : 'model_q4f16.onnx';
    return {
        id,
        label,
        detail,
        size,
        supported: gpu.webgpu,
        spec: { kind: 'llm', repo, device: 'webgpu', dtype },
        probe: probeUrl(repo, file),
    };
}

export function summaryModels(gpu: GpuSupport): ModelOption[] {
    return [
        llm(
            'qwen3-0.6b',
            'Light',
            'Short, rough notes. Check them carefully.',
            'onnx-community/Qwen3-0.6B-ONNX',
            gpu,
            gpu.f16 ? 'q4f16' : 'q4',
            gpu.f16 ? 545 : 880,
        ),
        llm('gemma3-1b', 'Balanced', 'Better Indonesian.', 'onnx-community/gemma-3-1b-it-ONNX', gpu, 'q4', 820),
    ];
}

export async function isSaved(option: ModelOption): Promise<boolean> {
    if (!('caches' in window)) return false;
    return Boolean(await caches.match(option.probe));
}
