import type { TranslationModel } from '../models';

export interface TranslateRequest {
    model: Pick<TranslationModel, 'repo' | 'revision' | 'multilingual'>;
    from: string;
    to: string;
    sentences: string[];
}

export type TranslateResponse = { done: number } | { translated: string[] } | { error: string };

type Translate = (text: string, options?: Record<string, unknown>) => Promise<{ translation_text: string }[]>;

/** Models kept loaded, oldest first: a conversation goes back and forth between two directions. */
const loaded = new Map<string, Promise<Translate>>();
const KEEP = 2;

async function load({ repo, revision }: TranslateRequest['model']): Promise<Translate> {
    const { env, pipeline } = await import('@huggingface/transformers');
    env.allowLocalModels = false;
    // The service worker already saves every download for offline use.
    env.useBrowserCache = false;
    const translate = await pipeline('translation', repo, { revision, device: 'wasm', dtype: 'q8' });
    return translate as unknown as Translate;
}

self.onmessage = async ({ data }: MessageEvent<TranslateRequest>) => {
    const reply = (response: TranslateResponse) => self.postMessage(response);
    try {
        const { model, sentences } = data;
        let pending = loaded.get(model.repo);
        if (!pending) {
            pending = load(model);
            loaded.set(model.repo, pending);
            for (const repo of loaded.keys()) if (loaded.size > KEEP) loaded.delete(repo);
        }
        const translate = await pending;
        const options = model.multilingual ? { src_lang: data.from, tgt_lang: data.to } : {};
        const translated: string[] = [];
        // One at a time: the sentences differ in length, and each is a step to report and to stop at.
        for (const sentence of sentences) {
            const [result] = await translate(sentence, options);
            translated.push(result.translation_text.trim());
            reply({ done: translated.length });
        }
        reply({ translated });
    } catch (error) {
        loaded.delete(data.model.repo);
        reply({ error: error instanceof Error ? error.message : String(error) });
    }
};
