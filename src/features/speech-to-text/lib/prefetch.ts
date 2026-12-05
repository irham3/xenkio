import { huggingFaceUrls, prefetchFiles, prefetchTransformersRuntime, webGpuFeatures } from '@/lib/prefetch';
import { DEFAULT_WHISPER_MODEL, WHISPER_MODELS, type WhisperModelId } from '../constants';

const TEXT_FILES = [
    'config.json',
    'preprocessor_config.json',
    'generation_config.json',
    'tokenizer_config.json',
    'tokenizer.json',
];

/** Saves the files the worker would download on this device (fp32 encoder and 4-bit decoder with WebGPU, 8-bit without). */
export async function prefetchWhisperModel(model: WhisperModelId = DEFAULT_WHISPER_MODEL): Promise<void> {
    const gpu = Boolean(await webGpuFeatures());
    const weights = gpu
        ? ['onnx/encoder_model.onnx', 'onnx/decoder_model_merged_q4.onnx']
        : ['onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'];
    await prefetchFiles(huggingFaceUrls(WHISPER_MODELS[model].repo, [...TEXT_FILES, ...weights]));
    await prefetchTransformersRuntime();
}
