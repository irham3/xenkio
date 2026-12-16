import type { TranslationModel } from '../models';

export interface TranslateRequest {
    model: Pick<TranslationModel, 'repo' | 'revision' | 'multilingual'>;
    from: string;
    to: string;
    sentences: string[];
}

export type TranslateResponse = { done: number } | { translated: string[] } | { error: string };

type Translate = (text: string, options?: Record<string, unknown>) => Promise<{ translation_text: string }[]>;

let loaded: { repo: string; translate: Promise<Translate> } | null = null;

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
        if (loaded?.repo !== model.repo) loaded = { repo: model.repo, translate: load(model) };
        const translate = await loaded.translate;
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
        loaded = null;
        reply({ error: error instanceof Error ? error.message : String(error) });
    }
};
