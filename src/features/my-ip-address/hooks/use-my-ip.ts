'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { IpState } from '../types';
import { lookupAddress, lookupIpInfo } from '../lib/ip-utils';

const INITIAL_STATE: IpState = {
    info: null,
    ipv4: null,
    ipv6: null,
    status: 'idle',
    error: null,
};

export function useMyIp() {
    const [state, setState] = useState<IpState>(INITIAL_STATE);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => () => abortRef.current?.abort(), []);

    // Runs only on request: looking up the address shares it with outside services.
    const lookup = useCallback(async () => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const { signal } = controller;
        setState({ ...INITIAL_STATE, status: 'loading' });

        try {
            const [info, ipv4, ipv6] = await Promise.all([
                lookupIpInfo(signal),
                lookupAddress('api.ipify.org', signal),
                lookupAddress('api6.ipify.org', signal),
            ]);
            if (signal.aborted) return;
            setState({ info, ipv4, ipv6, status: 'success', error: null });
        } catch (err) {
            if (signal.aborted) return;
            const error = err instanceof Error ? err.message : 'Failed to fetch IP information';
            setState({ ...INITIAL_STATE, status: 'error', error });
        }
    }, []);

    return { state, lookup };
}
