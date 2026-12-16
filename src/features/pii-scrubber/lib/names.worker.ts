import type { NameModel } from '../models';
import type { Token } from './detect';

export interface NamesRequest {
    model: Pick<NameModel, 'repo' | 'revision'>;
    pieces: string[];
}

export type NamesResponse = { done: number } | { tokens: Token[][] } | { error: string };

self.onmessage = async ({ data }: MessageEvent<NamesRequest>) => {
    const reply = (response: NamesResponse) => self.postMessage(response);
    try {
        const { env, pipeline } = await import('@huggingface/transformers');
        env.allowLocalModels = false;
        // The service worker already saves every download for offline use.
        env.useBrowserCache = false;
        const classify = await pipeline('token-classification', data.model.repo, {
            revision: data.model.revision,
            device: 'wasm',
            dtype: 'q8',
        });
        const tokens: Token[][] = [];
        for (const piece of data.pieces) {
            // Every token is wanted, tagged or not: their order is how names are placed in the text.
            tokens.push((await classify(piece, { ignore_labels: [] })) as Token[]);
            reply({ done: tokens.length });
        }
        reply({ tokens });
    } catch (error) {
        reply({ error: error instanceof Error ? error.message : String(error) });
    }
};
