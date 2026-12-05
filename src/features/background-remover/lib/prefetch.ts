import { huggingFaceUrls, prefetchFiles, prefetchTransformersRuntime, webGpuFeatures } from '@/lib/prefetch';
import { BG_MODELS } from '../constants';
import type { BgModelId } from '../types';

/** Saves the files the worker would download on this device (16-bit weights with WebGPU, 8-bit without). */
export async function prefetchBackgroundModel(modelId: BgModelId): Promise<void> {
    const model = BG_MODELS[modelId];
    const features = await webGpuFeatures();
    const f16 = Boolean(features?.has('shader-f16'));
    if (model.requiresWebGpu && !f16) throw new Error('This model needs a browser with WebGPU (16-bit) support.');
    const weights = f16 ? 'onnx/model_fp16.onnx' : 'onnx/model_quantized.onnx';
    await prefetchFiles(
        huggingFaceUrls(model.repo, ['config.json', 'preprocessor_config.json', weights], model.revision),
    );
    await prefetchTransformersRuntime();
}
