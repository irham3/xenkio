'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { Checksums } from '../types';
import { computeChecksums } from '../lib/checksum-utils';

interface ChecksumState {
    file: File | null;
    checksums: Checksums | null;
    progress: number;
    error: string | null;
}

const IDLE: ChecksumState = { file: null, checksums: null, progress: 0, error: null };

export function useChecksum() {
    const [state, setState] = useState<ChecksumState>(IDLE);
    const [expectedHash, setExpectedHash] = useState('');
    const runRef = useRef<AbortController | null>(null);

    useEffect(() => () => runRef.current?.abort(), []);

    const handleFile = useCallback(async (file: File) => {
        // A newer file replaces the running job, so a stale result can never be shown for it.
        runRef.current?.abort();
        const run = new AbortController();
        runRef.current = run;
        setState({ ...IDLE, file });

        try {
            const checksums = await computeChecksums(file, run.signal, (progress) => {
                if (!run.signal.aborted) setState((prev) => ({ ...prev, progress }));
            });
            if (!run.signal.aborted) setState({ file, checksums, progress: 100, error: null });
        } catch (error) {
            if (run.signal.aborted) return;
            const message = error instanceof Error ? error.message : 'Failed to read the file';
            setState({ ...IDLE, file, error: message });
        }
    }, []);

    const reset = useCallback(() => {
        runRef.current?.abort();
        setState(IDLE);
        setExpectedHash('');
    }, []);

    return {
        ...state,
        isComputing: state.file !== null && state.checksums === null && state.error === null,
        expectedHash,
        setExpectedHash,
        handleFile,
        reset,
    };
}
