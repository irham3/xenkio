import { useCallback, useEffect, useRef, useState } from 'react';
import type { Look } from '../lib/find';
import { useLeaveGuard } from '@/lib/leave-guard';

/** One piece of work at a time; starting or cancelling drops the one before. */
export function useJob(look: Look) {
    const [searched, setSearched] = useState<Look | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const current = useRef<AbortController | null>(null);

    const cancel = useCallback(() => {
        current.current?.abort();
        current.current = null;
        setBusy(false);
        setError(null);
    }, []);

    useEffect(() => () => current.current?.abort(), [look]);
    useLeaveGuard(busy, cancel);

    const run = useCallback(
        async (work: (signal: AbortSignal) => Promise<void>) => {
            cancel();
            const controller = new AbortController();
            current.current = controller;
            setBusy(true);
            try {
                await work(controller.signal);
                if (!controller.signal.aborted) setSearched(look);
            } catch (failure) {
                if (controller.signal.aborted) return;
                setError(failure instanceof Error ? failure.message : 'That did not work.');
            } finally {
                if (current.current === controller) setBusy(false);
            }
        },
        [cancel, look],
    );

    return { busy, error, run, cancel, currentResults: searched === look };
}
