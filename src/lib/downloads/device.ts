import { relaxedSimd, simd } from 'wasm-feature-detect';
import type { Device } from './catalog';

/** Minimal WebGPU surface; the project does not ship @webgpu/types. */
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<{ features: ReadonlySet<string> } | null> };
}

async function webGpuFeatures(): Promise<ReadonlySet<string> | null> {
    const nav: typeof navigator & GpuNavigator = navigator;
    if (!nav.gpu) return null;
    try {
        return (await nav.gpu.requestAdapter())?.features ?? null;
    } catch {
        return null;
    }
}

let device: Promise<Device> | null = null;

export function detectDevice(): Promise<Device> {
    device ??= Promise.all([webGpuFeatures(), simd(), relaxedSimd()]).then(([features, hasSimd, hasRelaxed]) => ({
        gpu: Boolean(features),
        f16: Boolean(features?.has('shader-f16')),
        simd: hasSimd,
        relaxedSimd: hasRelaxed,
    }));
    return device;
}
