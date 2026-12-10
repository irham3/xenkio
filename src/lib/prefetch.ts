import { whenCachingReady } from './service-worker';

/** Minimal WebGPU surface; the project does not ship @webgpu/types. */
interface GpuNavigator {
    gpu?: { requestAdapter(): Promise<{ features: ReadonlySet<string> } | null> };
}

/** Which WebGPU features the browser offers, or null without WebGPU. Models pick their weights from this. */
export async function webGpuFeatures(): Promise<ReadonlySet<string> | null> {
    const nav: typeof navigator & GpuNavigator = navigator;
    if (!nav.gpu) return null;
    try {
        return (await nav.gpu.requestAdapter())?.features ?? null;
    } catch {
        return null;
    }
}

/**
 * Downloads files through the service worker, which saves them for offline use. Used for models, where
 * starting the real runtime just to fetch weights is slow and can hang next to another WebGPU session.
 */
export async function prefetchFiles(urls: string[]): Promise<void> {
    await whenCachingReady();
    for (const url of urls) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Could not download ${url} (${response.status})`);
        await response.body?.pipeTo(new WritableStream());
    }
}

/** URLs transformers.js requests for a Hugging Face repo, in the form it builds them. */
export function huggingFaceUrls(repo: string, files: string[], revision = 'main'): string[] {
    return files.map((file) => `https://huggingface.co/${repo}/resolve/${revision}/${file}`);
}

/** The ONNX runtime (script and wasm) transformers.js loads from jsdelivr; without it a saved model cannot start offline. */
export async function prefetchTransformersRuntime(): Promise<void> {
    const { env } = await import('@huggingface/transformers');
    const base = `https://cdn.jsdelivr.net/npm/@huggingface/transformers@${env.version}/dist/`;
    await prefetchFiles(
        ['ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm'].map((file) => base + file),
    );
}

const PARALLEL_DOWNLOADS = 6;

async function download(url: string): Promise<void> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} (${response.status})`);
    await response.body?.pipeTo(new WritableStream());
}

/** Downloads the given pages and every script, style and font the build contains, so any tool opens offline. */
export async function prefetchApp(pages: string[]): Promise<void> {
    await whenCachingReady();
    const response = await fetch('/offline-manifest.json');
    if (!response.ok) throw new Error('The list of app files is missing');
    const assets: unknown = await response.json();
    const queue = [
        ...new Set([
            '/',
            '/tools',
            '/offline-tools.json',
            ...pages,
            ...(Array.isArray(assets) ? assets.map(String) : []),
        ]),
    ];
    const failed: string[] = [];
    await Promise.all(
        Array.from({ length: PARALLEL_DOWNLOADS }, async () => {
            for (let url = queue.pop(); url !== undefined; url = queue.pop()) {
                await download(url).catch(() => failed.push(url));
            }
        }),
    );
    if (failed.length > 0) throw new Error(`${failed.length} files did not download, for example ${failed[0]}`);
}
