export interface EmbedRequest {
    repo: string;
    revision: string;
    texts: string[];
}

export type EmbedResponse = { done: number } | { vectors: Float32Array[] } | { error: string };

type Extract = (text: string, options: Record<string, unknown>) => Promise<{ data: Float32Array }>;

let loaded: { repo: string; extract: Promise<Extract> } | null = null;

async function load(repo: string, revision: string): Promise<Extract> {
    const { env, pipeline } = await import('@huggingface/transformers');
    env.allowLocalModels = false;
    // The service worker already saves every download for offline use.
    env.useBrowserCache = false;
    const extract = await pipeline('feature-extraction', repo, { revision, device: 'wasm', dtype: 'q8' });
    return extract as unknown as Extract;
}

self.onmessage = async ({ data: { repo, revision, texts } }: MessageEvent<EmbedRequest>) => {
    const reply = (response: EmbedResponse) => self.postMessage(response);
    try {
        if (loaded?.repo !== repo) loaded = { repo, extract: load(repo, revision) };
        const extract = await loaded.extract;
        const vectors: Float32Array[] = [];
        for (const text of texts) {
            const { data } = await extract(text, { pooling: 'mean', normalize: true });
            vectors.push(Float32Array.from(data));
            reply({ done: vectors.length });
        }
        reply({ vectors });
    } catch (error) {
        loaded = null;
        reply({ error: error instanceof Error ? error.message : String(error) });
    }
};
