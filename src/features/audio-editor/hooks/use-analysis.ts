import { useEffect, useState } from 'react';
import type { Analysis, AnalysisRequest } from '../lib/analysis.worker';
import type { Pcm } from '../lib/pcm';

/** Results already computed, kept per buffer so undo and redo redraw at once. */
const cache = new WeakMap<Pcm, Analysis>();

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, (analysis: Analysis) => void>();

function analysisWorker(): Worker {
    if (!worker) {
        worker = new Worker(new URL('../lib/analysis.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (event: MessageEvent<Analysis & { id: number }>) => {
            const { id, ...analysis } = event.data;
            waiting.get(id)?.(analysis);
            waiting.delete(id);
        };
    }
    return worker;
}

/** Waveform peaks and loudness of `pcm`, worked out off the main thread. */
export function analyse(pcm: Pcm): Promise<Analysis> {
    const hit = cache.get(pcm);
    if (hit) return Promise.resolve(hit);
    const id = nextId++;
    return new Promise((resolve) => {
        waiting.set(id, (analysis) => {
            cache.set(pcm, analysis);
            resolve(analysis);
        });
        // Copies go to the worker so the editor keeps its own samples
        const request: AnalysisRequest = { id, channels: pcm.channels, sampleRate: pcm.sampleRate };
        analysisWorker().postMessage(request);
    });
}

/** The analysis of `pcm`, or null until it is ready. */
export function useAnalysis(pcm: Pcm | null): Analysis | null {
    const [latest, setLatest] = useState<{ analysis: Analysis; source: Pcm } | null>(null);

    useEffect(() => {
        if (!pcm || cache.has(pcm)) return;
        let live = true;
        void analyse(pcm).then((analysis) => {
            if (live) setLatest({ analysis, source: pcm });
        });
        return () => {
            live = false;
        };
    }, [pcm]);

    if (!pcm) return null;
    return cache.get(pcm) ?? (latest?.source === pcm ? latest.analysis : null);
}
