'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import type { DnsLookupState, DnsRecordType } from '../types';
import { queryDns, toQueryName } from '../lib/dns-utils';

const INITIAL_STATE: DnsLookupState = {
    records: [],
    status: 'idle',
    error: null,
    queriedName: '',
    recordType: 'A',
};

export function useDnsLookup() {
    const [state, setState] = useState<DnsLookupState>(INITIAL_STATE);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => () => abortRef.current?.abort(), []);

    const setRecordType = useCallback((recordType: DnsRecordType) => {
        setState((prev) => ({ ...prev, recordType }));
    }, []);

    const lookup = useCallback(async (input: string, recordType: DnsRecordType) => {
        // A newer lookup cancels the older one so a late answer cannot overwrite it.
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        try {
            const queriedName = toQueryName(input, recordType);
            setState({ records: [], status: 'loading', error: null, queriedName, recordType });
            const records = await queryDns(queriedName, recordType, controller.signal);
            if (controller.signal.aborted) return;
            setState({ records, status: 'success', error: null, queriedName, recordType });
        } catch (err) {
            if (controller.signal.aborted) return;
            const error = err instanceof Error ? err.message : 'DNS lookup failed. Please try again.';
            setState((prev) => ({ ...prev, records: [], status: 'error', error, recordType }));
        }
    }, []);

    const reset = useCallback(() => {
        abortRef.current?.abort();
        setState(INITIAL_STATE);
    }, []);

    return { state, setRecordType, lookup, reset };
}
