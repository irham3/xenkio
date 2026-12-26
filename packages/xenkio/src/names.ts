import { chunks, namesFromTokens } from '@/features/pii-scrubber/lib/detect';
import { NAME_MODELS } from '@/features/pii-scrubber/models';
import { loadTransformers, MODEL_OPTIONS, once } from './extras';

const [, LARGE] = NAME_MODELS;

const loadClassifier = once(async (repo: string) => {
    const { pipeline } = await loadTransformers();
    return pipeline('token-classification', repo, { ...MODEL_OPTIONS, revision: LARGE.revision });
});

/**
 * Finds names of people with a model trained on English news, so expect it to miss some, above all in other
 * languages. Pass the result to `redactPersonalData` as `names`. The first use downloads the model.
 */
export async function findNames(text: string): Promise<string[]> {
    const classify = await loadClassifier(LARGE.repo);
    const names = new Set<string>();
    for (const piece of chunks(text)) {
        // Every token is wanted, tagged or not: their order is how names are placed in the text.
        const tokens = await classify(piece.text, { ignore_labels: [] });
        const found = namesFromTokens(
            piece.text,
            [tokens].flat(2).map(({ word, entity, score }) => ({ word, entity, score })),
        );
        for (const name of found) names.add(name.text);
    }
    return [...names];
}
