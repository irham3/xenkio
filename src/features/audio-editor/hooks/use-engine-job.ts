import { useCallback, useRef, useState } from 'react';
import { MissingDownloadError } from '@/lib/downloads';
import type { EngineJob } from '../lib/engine';

export interface BusyState {
    /** What the work is for, so its progress shows next to the control that started it. */
    task: 'open' | 'edit' | 'export';
    label: string;
    /** 0..1, or null while the length of the work is unknown. */
    progress: number | null;
    /** True while the audio engine is starting for the first time. */
    engineLoading: boolean;
}

const isAbort = (err: unknown) => err instanceof DOMException && err.name === 'AbortError';
const messageOf = (err: unknown) => {
    // The browser's own wording ("Array buffer allocation failed") does not say what to do.
    if (err instanceof RangeError && /alloc|memory/i.test(err.message)) {
        return 'The browser ran out of memory. Close other tabs, or work on a shorter part of this sound.';
    }
    return err instanceof Error && err.message ? err.message : 'Something went wrong. Try again or reload the page.';
};

/** One slow job at a time with progress, Cancel, an error for the person and a flag for a missing audio engine. */
export function useEngineJob() {
    const [busy, setBusy] = useState<BusyState | null>(null);
    const [error, setError] = useState<string | null>(null);
    /** The last job needed the audio engine, which is not downloaded. */
    const [needsEngine, setNeedsEngine] = useState(false);
    const abortRef = useRef<AbortController | null>(null);

    /** Runs slow work with progress and Cancel. Returns null when it was cancelled or failed. */
    const run = useCallback(
        async <T>(task: BusyState['task'], label: string, work: (job: EngineJob) => Promise<T>): Promise<T | null> => {
            const controller = new AbortController();
            abortRef.current = controller;
            setError(null);
            setNeedsEngine(false);
            setBusy({ task, label, progress: null, engineLoading: false });
            const job: EngineJob = {
                signal: controller.signal,
                onProgress: (progress) => setBusy((prev) => prev && { ...prev, progress }),
                onEngineLoading: (engineLoading) => setBusy((prev) => prev && { ...prev, engineLoading }),
            };
            try {
                return await work(job);
            } catch (err) {
                if (err instanceof MissingDownloadError) setNeedsEngine(true);
                if (!controller.signal.aborted && !isAbort(err)) setError(messageOf(err));
                return null;
            } finally {
                if (abortRef.current === controller) abortRef.current = null;
                setBusy(null);
            }
        },
        [],
    );

    const cancel = useCallback(() => abortRef.current?.abort(), []);

    return { busy, error, setError, needsEngine, run, cancel };
}
