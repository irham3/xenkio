import { assertDownloaded } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';
import type { NameModel } from '../models';
import { chunks, findPatterns, namesFromTokens, withoutOverlaps, type Span, type Token } from './detect';
import type { NamesResponse } from './names.worker';

/** What to look for besides the fixed rules. */
export interface Look {
    model: NameModel | null;
    terms: string[];
}

function runModel(model: NameModel, pieces: string[], signal: AbortSignal): Promise<Token[][]> {
    const worker = new Worker(new URL('./names.worker.ts', import.meta.url), { type: 'module' });
    return new Promise<Token[][]>((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        worker.onerror = () => reject(new Error('The name model could not start.'));
        worker.onmessage = ({ data }: MessageEvent<NamesResponse>) => {
            if ('tokens' in data) resolve(data.tokens);
            else if ('error' in data) reject(new Error(data.error));
        };
        worker.postMessage({ model: { repo: model.repo, revision: model.revision }, pieces });
    }).finally(() => worker.terminate());
}

/** The personal data in each text. Names are only looked for when a model is given. */
export async function findInTexts(texts: string[], look: Look, signal: AbortSignal): Promise<Span[][]> {
    const { model, terms } = look;
    const found = texts.map((text) => findPatterns(text, terms));
    if (!model) return found;
    await assertDownloaded(model.downloadId);
    await whenCachingReady();
    signal.throwIfAborted();
    const pieces = texts.flatMap((text, index) => chunks(text).map((piece) => ({ ...piece, index })));
    const tokens = await runModel(
        model,
        pieces.map((piece) => piece.text),
        signal,
    );
    const names = texts.map((): Span[] => []);
    pieces.forEach((piece, i) => {
        for (const span of namesFromTokens(piece.text, tokens[i])) {
            names[piece.index].push({ ...span, start: span.start + piece.offset, end: span.end + piece.offset });
        }
    });
    // A pattern's match is exact, so a name that runs into one gives way.
    return found.map((spans, index) => withoutOverlaps([...spans, ...names[index]]));
}
