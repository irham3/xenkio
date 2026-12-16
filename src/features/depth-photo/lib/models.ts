/** Depth Anything V2 Small (Apache-2.0). The larger V2 models are non-commercial and are not used. */
export const DEPTH_REPO = 'onnx-community/depth-anything-v2-small';
export const DEPTH_REVISION = '4472b7362082ad9968fee890ca0f1e5aca36b93d';

export type DepthModelId = 'compact' | 'gpu';

export const DEPTH_MODELS = {
    compact: {
        downloadId: 'depth-compact',
        label: 'Smaller download',
        detail: 'Runs on the processor, in any current browser.',
        device: 'wasm',
        dtype: 'q8',
        file: 'onnx/model_quantized.onnx',
        bytes: 27_258_801,
    },
    gpu: {
        downloadId: 'depth-gpu',
        label: 'Graphics card',
        detail: 'Faster, and with finer weights. Needs WebGPU (16-bit).',
        device: 'webgpu',
        dtype: 'fp16',
        file: 'onnx/model_fp16.onnx',
        bytes: 49_642_442,
    },
} as const;
