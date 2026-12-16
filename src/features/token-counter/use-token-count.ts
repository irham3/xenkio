import { useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';
import type { CountRequest, CountResponse } from './lib/tokenizer.worker';
import { tokenizerDownloadId, type Tokenizer } from './tokenizers';

interface Count {
    /** The text and tokenizer this count belongs to. */
    key: string;
    count: number;
    segments: { text: string; tokens: number }[];
    error: string | null;
}

/** Counts in a worker, shortly after typing pauses. `ready` is false until the tokenizer is saved. */
export function useTokenCount(text: string, tokenizer: Tokenizer, ready: boolean) {
    const [result, setResult] = useState<Count | null>(null);
    const workerRef = useRef<Worker | null>(null);
    const requestRef = useRef(0);
    const key = `${tokenizer.id}\n${text}`;

    useEffect(() => () => workerRef.current?.terminate(), []);

    useEffect(() => {
        const request = ++requestRef.current;
        if (!text || !ready) return;
        const done = (count: number, segments: Count['segments'], error: string | null) => {
            if (request === requestRef.current) setResult({ key, count, segments, error });
        };
        const timer = setTimeout(async () => {
            try {
                if (tokenizer.kind === 'hub') await assertDownloaded(tokenizerDownloadId(tokenizer.id));
                await whenCachingReady();
                const worker = (workerRef.current ??= new Worker(
                    new URL('./lib/tokenizer.worker.ts', import.meta.url),
                    { type: 'module' },
                ));
                worker.onmessage = ({ data }: MessageEvent<CountResponse>) => {
                    if (data.request !== requestRef.current) return;
                    if ('error' in data) setResult({ key, count: 0, segments: [], error: data.error });
                    else setResult({ key, count: data.count, segments: data.segments, error: null });
                };
                worker.onerror = () => done(0, [], 'The tokenizer could not start.');
                worker.postMessage({ request, tokenizer: tokenizer.id, text } satisfies CountRequest);
            } catch (error) {
                done(0, [], error instanceof Error ? error.message : String(error));
            }
        }, 200);
        return () => clearTimeout(timer);
    }, [key, text, tokenizer, ready]);

    const current = result?.key === key ? result : null;
    return { result: current, counting: Boolean(text) && ready && !current };
}
