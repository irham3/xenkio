import { useState, useEffect, useCallback } from 'react';
import type { EngineStatus, LoadingStrategy } from '../types';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { convertDocument, prepareEngine } from '../lib/engine';

export function useDocToMd(strategy: LoadingStrategy) {
    const [status, setStatus] = useState<EngineStatus>('loading');
    const [error, setError] = useState<string | null>(null);
    const saved = useDownloaded(strategy === 'lazy' ? 'python-documents' : 'python-markitdown');

    useEffect(() => {
        if (!saved) return;
        let active = true;
        // Deferred, so a stored strategy applied right after hydration wins before anything starts.
        const timeout = setTimeout(() => {
            setStatus('loading');
            setError(null);
            prepareEngine(strategy).then(
                ({ degraded }) => {
                    if (!active) return;
                    setError(
                        degraded ? 'MarkItDown could not be loaded. Using the lightweight parsers instead.' : null,
                    );
                    setStatus('ready');
                },
                (err: unknown) => {
                    console.error('Pyodide initialization error:', err);
                    if (!active) return;
                    setError(err instanceof Error ? err.message : 'Failed to load the converter.');
                    setStatus('error');
                },
            );
        }, 0);
        return () => {
            active = false;
            clearTimeout(timeout);
        };
    }, [strategy, saved]);

    const convertFile = useCallback((file: File) => convertDocument(file, strategy), [strategy]);

    return {
        engineStatus: saved ? status : ('missing' as const),
        engineError: saved ? error : null,
        convertFile,
    };
}
