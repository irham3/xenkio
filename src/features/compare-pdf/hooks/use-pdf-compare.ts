import { useState, useCallback, useEffect, useRef } from 'react';
import { useLeaveGuard } from '@/lib/leave-guard';
import {
    CompareResult,
    CompareStatus,
    PageDiffResult,
    PdfInfo,
    RenderedPage,
} from '../types';
import { loadPdfInfo, renderPdfPage } from '../lib/pdf-renderer';
import { comparePages } from '../lib/pixel-diff';
import { toast } from 'sonner';

const DEFAULT_SCALE = 1.5;

const revokeDiffs = (pages: PageDiffResult[]) => pages.forEach((page) => URL.revokeObjectURL(page.diffUrl));

export function usePdfCompare() {
    const [status, setStatus] = useState<CompareStatus>('idle');
    const [pdfA, setPdfA] = useState<PdfInfo | null>(null);
    const [pdfB, setPdfB] = useState<PdfInfo | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [result, setResult] = useState<CompareResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);
    const runRef = useRef<AbortController | null>(null);
    useLeaveGuard(status === 'comparing', () => runRef.current?.abort());
    const isMountedRef = useRef(true);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            runRef.current?.abort();
        };
    }, []);

    // Each pdf.js document is freed when it is replaced, cleared or the tool closes.
    useEffect(() => () => { void pdfA?.destroy(); }, [pdfA]);
    useEffect(() => () => { void pdfB?.destroy(); }, [pdfB]);

    useEffect(() => {
        if (!result) return;
        return () => revokeDiffs(result.pages);
    }, [result]);

    const loadPdf = useCallback(
        async (file: File, side: 'a' | 'b') => {
            setError(null);
            setStatus(side === 'a' ? 'loading-a' : 'loading-b');
            try {
                const info = await loadPdfInfo(file);
                if (!isMountedRef.current) {
                    await info.destroy();
                    return;
                }
                if (side === 'a') {
                    setPdfA(info);
                } else {
                    setPdfB(info);
                }
                setStatus('ready');
                setResult(null);
                setCurrentPage(1);
            } catch (err) {
                const msg =
                    err instanceof Error ? err.message : 'Failed to load PDF';
                setError(msg);
                setStatus('error');
                toast.error(`Failed to load PDF: ${msg}`);
            }
        },
        []
    );

    const clearPdf = useCallback((side: 'a' | 'b') => {
        if (side === 'a') {
            setPdfA(null);
        } else {
            setPdfB(null);
        }
        setResult(null);
        setError(null);
        setStatus('idle');
        setCurrentPage(1);
    }, []);

    const compare = useCallback(async () => {
        if (!pdfA || !pdfB) return;
        runRef.current?.abort();
        const run = new AbortController();
        runRef.current = run;
        setStatus('comparing');
        setProgress(0);
        setError(null);

        const pages: PageDiffResult[] = [];
        try {
            const totalPages = Math.max(pdfA.numPages, pdfB.numPages);

            // Pages are rendered and released one pair at a time to keep memory flat.
            for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
                const a = await renderPdfPage(pdfA, pageNumber, DEFAULT_SCALE, run.signal);
                const b = await renderPdfPage(pdfB, pageNumber, DEFAULT_SCALE, run.signal);
                const { diffPercentage, diffImage } = await comparePages(a, b);
                run.signal.throwIfAborted();
                pages.push({
                    pageNumber,
                    diffPercentage,
                    onlyIn: !a ? 'b' : !b ? 'a' : null,
                    diffUrl: URL.createObjectURL(diffImage),
                });
                setProgress(Math.round((pageNumber / totalPages) * 100));
            }

            setResult({ pages, totalPages });
            setCurrentPage(1);
            setStatus('complete');
            toast.success(`Comparison complete: ${totalPages} page${totalPages !== 1 ? 's' : ''} analysed`);
        } catch (err) {
            revokeDiffs(pages);
            if (run.signal.aborted) return;
            console.error(err);
            const msg =
                err instanceof Error ? err.message : 'Comparison failed';
            setError(msg);
            setStatus('error');
            toast.error(`Comparison failed: ${msg}`);
        }
    }, [pdfA, pdfB]);

    const getRenderedPage = useCallback(
        async (side: 'a' | 'b', pageNumber: number, signal: AbortSignal): Promise<RenderedPage | null> => {
            const info = side === 'a' ? pdfA : pdfB;
            if (!info) return null;
            return renderPdfPage(info, pageNumber, DEFAULT_SCALE, signal);
        },
        [pdfA, pdfB]
    );

    const reset = useCallback(() => {
        runRef.current?.abort();
        setPdfA(null);
        setPdfB(null);
        setResult(null);
        setStatus('idle');
        setError(null);
        setProgress(0);
        setCurrentPage(1);
    }, []);

    return {
        status,
        pdfA,
        pdfB,
        currentPage,
        setCurrentPage,
        result,
        error,
        progress,
        loadPdf,
        clearPdf,
        compare,
        getRenderedPage,
        reset,
    };
}
