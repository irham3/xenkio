'use client';

import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { PDFDocument } from 'pdf-lib';
import { DriveLinkImport } from '@/components/shared';
import { PdfUploader } from '@/features/pdf-to-word/components/pdf-uploader';
import { ConversionPanel } from '@/features/pdf-to-word/components/conversion-panel';
import { usePdfToWord } from '@/features/pdf-to-word/hooks/use-pdf-to-word';
import { PdfFile, ConversionMode } from '@/features/pdf-to-word/types';
import { warmOcr } from '@/features/pdf-to-word/utils/ocr';

export function PdfToWordClient() {
    const [pdfFile, setPdfFile] = useState<PdfFile | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [mode, setMode] = useState<ConversionMode>('layout');

    const { convertToWord, downloadResult, status, progress, error, result, reset } = usePdfToWord(mode);

    // Fetch the default OCR language data now so scanned pages also convert offline.
    useEffect(() => {
        if (mode !== 'flow') return;
        warmOcr('ind+eng').catch(() => undefined);
    }, [mode]);

    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            const file = acceptedFiles[0];
            if (!file) return;

            setLoadError(null);

            // Some systems report no MIME type, so the extension counts too.
            if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
                setLoadError('Please upload a valid PDF file');
                return;
            }

            try {
                const arrayBuffer = await file.arrayBuffer();
                const pdfDoc = await PDFDocument.load(arrayBuffer);

                setPdfFile({
                    file,
                    name: file.name,
                    size: file.size,
                    pageCount: pdfDoc.getPageCount(),
                    arrayBuffer,
                });
                reset();
            } catch (err) {
                console.error('Error loading PDF:', err);
                setLoadError('Failed to load PDF. The file may be corrupted or password-protected.');
            }
        },
        [reset],
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        onDropRejected: () => setLoadError('Please upload a single PDF file'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    const handleReset = () => {
        setPdfFile(null);
        setLoadError(null);
        reset();
    };

    const handleConvert = (ocrLanguages: string | null) => {
        if (pdfFile) {
            convertToWord(pdfFile, ocrLanguages);
        }
    };

    if (!pdfFile) {
        return (
            <div>
                <PdfUploader isDragActive={isDragActive} getRootProps={getRootProps} getInputProps={getInputProps} />
                <DriveLinkImport onFile={(file) => void onDrop([file])} />

                {loadError && (
                    <div role="alert" className="mt-4">
                        <div className="p-4 bg-error-50 border border-error-500/20 rounded-xl text-center">
                            <p className="text-sm text-error-600">{loadError}</p>
                        </div>
                    </div>
                )}

                <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-2">
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">What carries over</h2>
                        <p className="text-sm leading-relaxed">
                            Exact layout keeps lines, boxes, shaded bars, colors, pictures and filled form fields in
                            place. Each line of text is an editable text box.
                        </p>
                        <p className="text-sm leading-relaxed">
                            Editable text flow rebuilds paragraphs and tables you can reflow, but colors, columns and
                            vector graphics are not recreated.
                        </p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Scanned pages</h2>
                        <p className="text-sm leading-relaxed">
                            Exact layout keeps a scanned page as a picture. To get its text, use Editable text flow with
                            OCR, which is slower.
                        </p>
                        <p className="text-sm leading-relaxed">
                            Exact layout needs no download. Editable text flow loads its converter and OCR language data
                            from a public CDN.
                        </p>
                    </section>
                </div>
            </div>
        );
    }

    return (
        <div>
            <ConversionPanel
                file={pdfFile}
                status={status}
                progress={progress}
                error={error}
                result={result}
                mode={mode}
                onModeChange={setMode}
                onConvert={handleConvert}
                onDownload={downloadResult}
                onReset={handleReset}
            />
        </div>
    );
}
