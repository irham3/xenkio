'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import type { CheckMethod, HttpStatusCheckerState } from '../types';
import { checkUrlStatus, parseTarget } from '../lib/checker-utils';

const DEFAULT_STATE: HttpStatusCheckerState = {
    result: null,
    status: 'idle',
    error: null,
};

export function useHttpStatusChecker() {
    const [state, setState] = useState<HttpStatusCheckerState>(DEFAULT_STATE);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => () => abortRef.current?.abort(), []);

    const check = useCallback(async (rawUrl: string, method: CheckMethod) => {
        // A newer check cancels the older one so a late answer cannot overwrite it.
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        try {
            const target = parseTarget(rawUrl);
            setState({ result: null, status: 'loading', error: null });
            const result = await checkUrlStatus(target, method, controller.signal);
            if (controller.signal.aborted) return;
            setState({ result, status: 'success', error: null });
        } catch (err) {
            if (controller.signal.aborted) return;
            const error = err instanceof Error ? err.message : 'Failed to check URL status.';
            setState({ result: null, status: 'error', error });
        }
    }, []);

    const reset = useCallback(() => {
        abortRef.current?.abort();
        setState(DEFAULT_STATE);
    }, []);

    return { state, check, reset };
}
