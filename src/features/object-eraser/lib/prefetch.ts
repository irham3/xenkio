import { prefetchFiles } from '@/lib/prefetch';
import { ERASE_MODELS } from '../constants';

/** Saves both models and the ONNX runtime files the worker loads, so the tool works offline. */
export async function prefetchEraserModels(): Promise<void> {
    const { env } = await import('onnxruntime-web');
    const runtime = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${env.versions.web}/dist/`;
    await prefetchFiles([
        ...Object.values(ERASE_MODELS).map((model) => model.url),
        ...['ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm'].map((file) => runtime + file),
    ]);
}
