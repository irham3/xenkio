import { useState, useCallback, useEffect, useRef } from 'react';
import { ConversionOptions, ConversionResult, ConversionStatus } from '../types';
import { convertPdfToImages } from '../lib/pdf-image-converter';
import { toast } from 'sonner';
import { useLeaveGuard } from '@/lib/leave-guard';

export function usePdfToImage() {
    const [status, setStatus] = useState<ConversionStatus>('idle');
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState<ConversionResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const runRef = useRef<AbortController | null>(null);
    useLeaveGuard(status === 'processing', () => runRef.current?.abort());

    // Cancels the running conversion when the tool is closed.
    useEffect(() => () => runRef.current?.abort(), []);

    useEffect(() => {
        if (!result) return;
        return () => result.images.forEach((image) => URL.revokeObjectURL(image.imageUrl));
    }, [result]);

    const convert = useCallback(async (file: File, options: ConversionOptions) => {
        runRef.current?.abort();
        const run = new AbortController();
        runRef.current = run;
        setStatus('processing');
        setProgress(0);
        setError(null);
        setResult(null);

        try {
            const converted = await convertPdfToImages(file, options, setProgress, run.signal);
            if (run.signal.aborted) {
                converted.images.forEach((image) => URL.revokeObjectURL(image.imageUrl));
                return;
            }
            setResult(converted);
            setStatus('completed');
            toast.success('PDF converted to images');
            if (converted.reducedPages > 0) {
                toast.warning(
                    `${converted.reducedPages} oversized ${converted.reducedPages === 1 ? 'page was' : 'pages were'} exported at a lower resolution to stay within browser limits.`,
                );
            }
        } catch (err) {
            if (run.signal.aborted) return;
            console.error('Conversion failed:', err);
            const message = err instanceof Error ? err.message : 'Unknown error';
            setError(message);
            setStatus('error');
            toast.error(message);
        }
    }, []);

    const reset = useCallback(() => {
        runRef.current?.abort();
        setStatus('idle');
        setProgress(0);
        setResult(null);
        setError(null);
    }, []);

    return {
        convert,
        reset,
        status,
        progress,
        result,
        error,
    };
}
