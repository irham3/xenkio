import { useState, useCallback, useEffect, useRef } from 'react';
import { useLeaveGuard } from '@/lib/leave-guard';
import { toast } from 'sonner';
import { EncryptedFileError } from '@/features/merge-pdf/lib/pdf-utils';
import { compressPdf } from '../lib/pdf-compressor-logic';
import { CompressionSettings, CompressionResult } from '../types';
import { DEFAULT_SETTINGS } from '../constants';

function describeError(error: unknown): string {
    if (error instanceof EncryptedFileError) return error.message;
    // Messages thrown by the compressor itself are written for the user.
    if (error instanceof Error && error.message.startsWith('This PDF')) return error.message;
    return 'Failed to compress PDF. The file may be damaged.';
}

export function usePDFCompressor() {
    const [file, setFile] = useState<File | null>(null);
    const [settings, setSettings] = useState<CompressionSettings>(DEFAULT_SETTINGS);
    const [progress, setProgress] = useState<number | null>(null);
    const [result, setResult] = useState<CompressionResult | null>(null);
    const jobRef = useRef<AbortController | null>(null);

    // Frees the result Blob once it is replaced, cleared, or the page is left.
    useEffect(
        () => () => {
            if (result?.url) URL.revokeObjectURL(result.url);
        },
        [result],
    );

    useEffect(() => () => jobRef.current?.abort(), []);

    const cancel = useCallback(() => {
        jobRef.current?.abort();
        jobRef.current = null;
        setProgress(null);
        setResult(null);
    }, []);

    useLeaveGuard(progress !== null, cancel);

    const selectFile = useCallback(
        (next: File | null) => {
            cancel();
            setFile(next);
        },
        [cancel],
    );

    // A result belongs to the settings that produced it.
    const updateSettings = useCallback((updates: Partial<CompressionSettings>) => {
        setSettings((prev) => ({ ...prev, ...updates }));
        setResult(null);
    }, []);

    const compress = async () => {
        if (!file || jobRef.current) return;
        const job = new AbortController();
        jobRef.current = job;
        setProgress(0);
        try {
            const { blob, missedTarget } = await compressPdf(file, settings, job.signal, (percent) => {
                if (!job.signal.aborted) setProgress(percent);
            });
            if (job.signal.aborted) return;
            const isSmaller = blob.size < file.size;
            setResult({
                originalSize: file.size,
                compressedSize: isSmaller ? blob.size : file.size,
                url: isSmaller ? URL.createObjectURL(blob) : null,
                targetMissed: missedTarget,
            });
            if (isSmaller) toast.success('PDF compressed');
        } catch (error) {
            if (job.signal.aborted) return;
            console.error(error);
            toast.error(describeError(error));
        } finally {
            if (jobRef.current === job) {
                jobRef.current = null;
                setProgress(null);
            }
        }
    };

    return {
        file,
        selectFile,
        settings,
        updateSettings,
        progress,
        result,
        compress,
    };
}
