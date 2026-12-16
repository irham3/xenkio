'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { WordFile, ConversionStatus } from '../types';
import { renderDocx, printSections } from '../lib/docx-render';
import { sectionsToPdf } from '../lib/pdf';
import { useLeaveGuard } from '@/lib/leave-guard';

export function useWordToPdf() {
    const [status, setStatus] = useState<ConversionStatus>('idle');
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
    const [isPreparingPrint, setIsPreparingPrint] = useState(false);
    const abortRef = useRef<AbortController | null>(null);
    useLeaveGuard(status === 'processing', () => abortRef.current?.abort());
    // The print dialog reads from this frame, so it lives until the next job or unmount.
    const printFrameRef = useRef<HTMLIFrameElement | null>(null);

    const startJob = useCallback(() => {
        abortRef.current?.abort();
        printFrameRef.current?.remove();
        printFrameRef.current = null;
        const controller = new AbortController();
        abortRef.current = controller;
        return controller.signal;
    }, []);

    useEffect(
        () => () => {
            abortRef.current?.abort();
            printFrameRef.current?.remove();
        },
        [],
    );

    const fail = useCallback((err: unknown) => {
        console.error('Conversion error:', err);
        setError(
            err instanceof Error ? err.message : 'Conversion failed. Please ensure the file is a valid .docx document.',
        );
        setStatus('error');
    }, []);

    const convertToPdf = useCallback(
        async (wordFile: WordFile) => {
            const signal = startJob();
            setStatus('processing');
            setProgress(10);
            setError(null);
            setPdfBlob(null);

            try {
                const rendered = await renderDocx(wordFile.file, { pageMarks: true });
                try {
                    signal.throwIfAborted();
                    setProgress(30);
                    const blob = await sectionsToPdf(rendered.sections, signal, (fraction) => {
                        setProgress(Math.round(30 + fraction * 70));
                    });
                    signal.throwIfAborted();
                    setPdfBlob(blob);
                    setStatus('completed');
                } finally {
                    rendered.frame.remove();
                }
            } catch (err: unknown) {
                if (!signal.aborted) fail(err);
            }
        },
        [startJob, fail],
    );

    const printDocument = useCallback(
        async (wordFile: WordFile) => {
            const signal = startJob();
            setIsPreparingPrint(true);

            try {
                const rendered = await renderDocx(wordFile.file);
                if (signal.aborted) {
                    rendered.frame.remove();
                    return;
                }
                printFrameRef.current = rendered.frame;
                printSections(rendered);
            } catch (err: unknown) {
                if (!signal.aborted) fail(err);
            } finally {
                if (!signal.aborted) setIsPreparingPrint(false);
            }
        },
        [startJob, fail],
    );

    const reset = useCallback(() => {
        startJob();
        setStatus('idle');
        setProgress(0);
        setError(null);
        setPdfBlob(null);
        setIsPreparingPrint(false);
    }, [startJob]);

    return {
        convertToPdf,
        printDocument,
        isPreparingPrint,
        reset,
        status,
        progress,
        error,
        pdfBlob,
    };
}
