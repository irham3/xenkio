import { useState, useCallback, useRef, useEffect } from 'react';
import type { PdfFile, ConversionResult, ConversionStatus, ConversionMode } from '../types';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { loadEngine } from '../utils/engine';
import { scanPdf } from '../utils/ocr';
import { convertLayout } from '../utils/layout-docx';
import { useLeaveGuard } from '@/lib/leave-guard';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const INPUT_PATH = '/tmp/input.pdf';
const OUTPUT_PATH = '/tmp/output.docx';

/** Python errors arrive as a full traceback; the last line is the useful part. */
function describeError(err: unknown, fallback: string): string {
    if (!(err instanceof Error)) return fallback;
    return err.message.trim().split('\n').pop() || fallback;
}

export function usePdfToWord(mode: ConversionMode) {
    const [engine, setEngine] = useState<'loading' | 'ready' | 'error'>('loading');
    const [engineError, setEngineError] = useState<string | null>(null);
    const [job, setJob] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
    const [progress, setProgress] = useState(0);
    const [jobError, setJobError] = useState<string | null>(null);
    const [result, setResult] = useState<ConversionResult | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const engineSaved = useDownloaded('python-pdf');
    useLeaveGuard(job === 'processing', () => abortRef.current?.abort());

    useEffect(() => {
        if (mode === 'layout' || !engineSaved) return;
        let mounted = true;
        loadEngine().then(
            () => {
                if (mounted) setEngine('ready');
            },
            (err: unknown) => {
                console.error('Pyodide initialization error:', err);
                if (!mounted) return;
                setEngineError(describeError(err, 'Failed to load the converter.'));
                setEngine('error');
            },
        );
        return () => {
            mounted = false;
        };
    }, [mode, engineSaved]);

    useEffect(() => () => abortRef.current?.abort(), []);

    const convertToWord = useCallback(
        async (pdfFile: PdfFile, ocrLanguages: string | null) => {
            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;
            const { signal } = controller;

            setJob('processing');
            setProgress(5);
            setJobError(null);
            setResult(null);

            try {
                if (mode === 'layout') {
                    const layout = await convertLayout(new Uint8Array(pdfFile.arrayBuffer), signal, (fraction) => {
                        setProgress(Math.round(5 + fraction * 95));
                    });
                    signal.throwIfAborted();
                    setResult({
                        blob: layout.blob,
                        fileName: pdfFile.name.replace(/\.pdf$/i, '') + '.docx',
                        pageCount: layout.pageCount,
                        unreadScannedPages: 0,
                        picturePages: layout.picturePages,
                    });
                    setProgress(100);
                    setJob('completed');
                    return;
                }
                // Retries the download if the first attempt failed.
                const pyodide = await loadEngine();
                signal.throwIfAborted();
                setEngine('ready');
                setEngineError(null);

                const input = new Uint8Array(pdfFile.arrayBuffer);
                const scan = await scanPdf(input, ocrLanguages, signal, (fraction) => {
                    setProgress(Math.round(10 + fraction * 50));
                });
                signal.throwIfAborted();
                setProgress(70);
                // The Python step runs on the main thread: let the progress paint first.
                await new Promise((resolve) => setTimeout(resolve, 50));

                pyodide.FS.writeFile(INPUT_PATH, input);
                pyodide.globals.set('ocr_json', JSON.stringify(scan.lines));
                try {
                    await pyodide.runPythonAsync(
                        `import json\nconvert_pdf_to_word('${INPUT_PATH}', '${OUTPUT_PATH}', json.loads(ocr_json))`,
                    );
                    signal.throwIfAborted();
                    setResult({
                        blob: new Blob([pyodide.FS.readFile(OUTPUT_PATH)], { type: DOCX_MIME }),
                        fileName: pdfFile.name.replace(/\.pdf$/i, '') + '.docx',
                        pageCount: pdfFile.pageCount,
                        unreadScannedPages: ocrLanguages ? 0 : scan.scannedPages,
                        picturePages: 0,
                    });
                } finally {
                    for (const path of [INPUT_PATH, OUTPUT_PATH]) {
                        try {
                            pyodide.FS.unlink(path);
                        } catch {
                            // The file was never written.
                        }
                    }
                }

                setProgress(100);
                setJob('completed');
            } catch (err: unknown) {
                if (signal.aborted) return;
                console.error('Conversion error:', err);
                setJobError(describeError(err, 'Conversion failed.'));
                setJob('error');
            }
        },
        [mode],
    );

    const downloadResult = useCallback(() => {
        if (!result) return;
        const url = URL.createObjectURL(result.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }, [result]);

    const reset = useCallback(() => {
        abortRef.current?.abort();
        setJob('idle');
        setProgress(0);
        setJobError(null);
        setResult(null);
    }, []);

    const status: ConversionStatus = job === 'idle' ? (mode === 'layout' || !engineSaved ? 'ready' : engine) : job;

    return {
        convertToWord,
        downloadResult,
        status,
        progress,
        error: jobError ?? (mode === 'flow' ? engineError : null),
        result,
        reset,
    };
}
