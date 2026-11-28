import { useCallback, useEffect, useRef, useState } from 'react';
import { PdfError, openPdf, type LoadedPdf } from './pdf';

/** Owns the open document: ignores stale loads and releases pdf.js memory. */
export function usePdfFile() {
    const [pdf, setPdf] = useState<LoadedPdf | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const request = useRef(0);

    useEffect(() => () => pdf?.close(), [pdf]);
    useEffect(() => {
        const requests = request;
        return () => {
            requests.current++;
        };
    }, []);

    /** `onLoaded` runs in the same render as the new document, to drop state tied to the old one. */
    const load = useCallback(async (file: File, onLoaded: () => void) => {
        const id = ++request.current;
        setIsLoading(true);
        setError(null);
        try {
            const next = await openPdf(file);
            if (id !== request.current) return next.close();
            onLoaded();
            setPdf(next);
        } catch (cause) {
            if (id !== request.current) return;
            console.error(cause);
            setError(cause instanceof PdfError ? cause.message : 'Failed to open the PDF file.');
        }
        setIsLoading(false);
    }, []);

    const close = useCallback(() => {
        request.current++;
        setPdf(null);
        setError(null);
        setIsLoading(false);
    }, []);

    return { pdf, error, isLoading, load, close };
}
