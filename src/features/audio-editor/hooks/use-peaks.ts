import { useEffect, useState } from 'react';
import type { Pcm } from '../lib/pcm';

/** Peaks already computed, kept per buffer so undo and redo redraw at once. */
const cache = new WeakMap<Pcm, Float32Array>();

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, (peaks: Float32Array) => void>();

function peaksWorker(): Worker {
    if (!worker) {
        worker = new Worker(new URL('../lib/peaks.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (event: MessageEvent<{ id: number; peaks: Float32Array }>) => {
            waiting.get(event.data.id)?.(event.data.peaks);
            waiting.delete(event.data.id);
        };
    }
    return worker;
}

function requestPeaks(pcm: Pcm): Promise<Float32Array> {
    const id = nextId++;
    return new Promise((resolve) => {
        waiting.set(id, resolve);
        // Copies go to the worker so the editor keeps its own samples
        peaksWorker().postMessage({ id, channels: pcm.channels });
    });
}

/** Waveform peaks of `pcm`, worked out off the main thread. Null until they are ready. */
export function usePeaks(pcm: Pcm | null): Float32Array | null {
    const [latest, setLatest] = useState<{ peaks: Float32Array; source: Pcm } | null>(null);

    useEffect(() => {
        if (!pcm || cache.has(pcm)) return;
        let live = true;
        void requestPeaks(pcm).then((peaks) => {
            cache.set(pcm, peaks);
            if (live) setLatest({ peaks, source: pcm });
        });
        return () => {
            live = false;
        };
    }, [pcm]);

    if (!pcm) return null;
    return cache.get(pcm) ?? (latest?.source === pcm ? latest.peaks : null);
}
