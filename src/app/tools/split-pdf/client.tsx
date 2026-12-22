'use client';

import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { StartSheet } from '@/components/tools/start-sheet';
import { SplitScene } from '@/features/split-pdf/components/split-scene';
import { SplitSettings } from '@/features/split-pdf/components/split-settings';
import { useSplitPdf } from '@/features/split-pdf/hooks/use-split-pdf';
import { PdfFile, SplitOptions } from '@/features/split-pdf/types';
import { describeLoadError, downloadBlob, pdfBlob } from '@/features/merge-pdf/lib/pdf-utils';
import { OutputFiles } from '@/components/tools/output-files';
import type { BatchEntry } from '@/lib/batch-download';

export function SplitPdfClient() {
    const [pdfFile, setPdfFile] = useState<PdfFile | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [outputs, setOutputs] = useState<BatchEntry[]>([]);
    const { loadPdf, splitPdf, isProcessing, progress } = useSplitPdf();

    // Frees the pdf.js document when the file is removed or the page is left.
    useEffect(
        () => () => {
            void pdfFile?.preview?.loadingTask.destroy();
        },
        [pdfFile],
    );

    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            const file = acceptedFiles[0];
            if (!file) return;

            setIsLoading(true);
            try {
                setPdfFile(await loadPdf(file));
            } catch (error) {
                console.error(error);
                toast.error(`Could not open ${file.name}: ${describeLoadError(error)}.`);
            } finally {
                setIsLoading(false);
            }
        },
        [loadPdf],
    );

    const dropzone = useDropzone({
        onDrop,
        onDropRejected: () => toast.error('Drop a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        disabled: isLoading,
    });

    const handleReset = () => {
        setPdfFile(null);
    };

    const handleSplit = async (options: SplitOptions) => {
        if (!pdfFile) return;

        try {
            const parts = await splitPdf(pdfFile, options);
            const baseName = pdfFile.name.replace(/\.pdf$/i, '');

            if (parts.length === 1) {
                const suffix = options.mode === 'custom' ? 'extracted' : 'split';
                downloadBlob(pdfBlob(parts[0].bytes), `${baseName}-${suffix}.pdf`);
            } else {
                const used = new Set<string>();
                setOutputs(
                    parts.map(({ label, bytes }) => {
                        // Repeated ranges would otherwise share one file name.
                        let name = `${baseName}-${label}`;
                        for (let copy = 2; used.has(name); copy++) name = `${baseName}-${label}-${copy}`;
                        used.add(name);
                        return { name: `${name}.pdf`, blob: pdfBlob(bytes) };
                    }),
                );
            }

            if (options.mode === 'fixed_size') {
                const oversized = parts.filter((part) => part.bytes.byteLength > options.limitBytes).length;
                if (oversized > 0) {
                    toast.warning(
                        `${oversized} part${oversized === 1 ? ' is' : 's are'} over the limit because a single page is larger than it.`,
                    );
                }
            }
        } catch (error) {
            console.error('Split failed:', error);
            toast.error('Failed to split this PDF.');
        }
    };

    if (!pdfFile) {
        return (
            <div>
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a PDF here"
                    hint="Cut it by page ranges, every few pages or by size"
                    action={isLoading ? 'Opening the PDF' : 'Choose a PDF'}
                    disabled={isLoading}
                    onFiles={(files) => void onDrop(files)}
                    sample={{ label: 'Try a sample contract', files: ['contract'] }}
                    scene={<SplitScene />}
                />

                <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-2">
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Page ranges</h2>
                        <p className="text-sm leading-relaxed">
                            Write ranges like 1-5, 8, 11-, where an open end runs to the last page.
                        </p>
                        <p className="text-sm leading-relaxed">
                            A reversed range such as 5-3 outputs those pages in reverse order.
                        </p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Files</h2>
                        <p className="text-sm leading-relaxed">
                            More than one output file is listed so you can download each one, or all as a ZIP.
                        </p>
                        <p className="text-sm leading-relaxed">
                            Password-protected or restricted PDFs must be unlocked first.
                        </p>
                    </section>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <OutputFiles
                files={outputs}
                zipName={`${pdfFile.name.replace(/\.pdf$/i, '')}-split.zip`}
                onClose={() => setOutputs([])}
            />
            <SplitSettings
                key={pdfFile.id}
                pdf={pdfFile}
                onReset={() => {
                    setOutputs([]);
                    handleReset();
                }}
                onSplit={handleSplit}
                isProcessing={isProcessing}
                progress={progress}
            />
        </div>
    );
}
