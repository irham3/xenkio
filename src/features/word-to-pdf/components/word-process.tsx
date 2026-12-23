'use client';

import { useMemo } from 'react';
import { DownloadSimple, Printer } from '@phosphor-icons/react/dist/ssr';
import { Progress } from '@/components/ui/progress';
import { ErrorSlip } from '@/components/tools/spread';
import { AddFiles } from '@/components/tools/start-sheet';
import { FirstPage, NameSheet } from '@/components/tools/first-page';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import type { useDropzone } from '@/lib/file-drop';
import type { WordFile, ConversionStatus } from '../types';

interface WordProcessProps {
    file: WordFile;
    status: ConversionStatus;
    progress: number;
    error: string | null;
    pdfBlob: Blob | null;
    dropzone: ReturnType<typeof useDropzone>;
    onConvert: () => void;
    onDownload: () => void;
    onPrint: () => void;
    isPreparingPrint: boolean;
}

export function WordProcess({
    file,
    status,
    progress,
    error,
    pdfBlob,
    dropzone,
    onConvert,
    onDownload,
    onPrint,
    isPreparingPrint,
}: WordProcessProps) {
    const pdf = useMemo(
        () => (pdfBlob ? new File([pdfBlob], 'converted.pdf', { type: 'application/pdf' }) : null),
        [pdfBlob],
    );

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem]">
            {pdf && status === 'completed' ? (
                <FirstPage file={pdf} className="mx-auto" />
            ) : (
                <NameSheet name={file.name} />
            )}

            <div className="tool-side space-y-4">
                <div>
                    <h2 className="text-xl font-semibold break-words text-ink">{file.name}</h2>
                    <p className="text-gray-600 tabular-nums">{formatSize(file.size)}</p>
                </div>

                {status === 'idle' && (
                    <>
                        <button type="button" className="btn-primary min-h-12 w-full" onClick={onConvert}>
                            Convert to PDF
                        </button>
                        <button
                            type="button"
                            className="btn-secondary w-full"
                            onClick={onPrint}
                            disabled={isPreparingPrint}
                        >
                            <Printer className="size-4" weight="bold" aria-hidden="true" />
                            {isPreparingPrint ? 'Preparing' : 'Print or save as PDF'}
                        </button>
                        <p className="text-[0.9375rem] text-gray-600">
                            Convert keeps the layout with selectable text. Printing to PDF gives sharper text
                        </p>
                    </>
                )}

                {status === 'processing' && (
                    <div className="space-y-2" role="status">
                        <p className="flex justify-between text-ink">
                            <span>Converting</span>
                            <span className="tabular-nums">{progress}%</span>
                        </p>
                        <Progress value={progress} className="h-2" aria-label="Conversion progress" />
                    </div>
                )}

                {status === 'completed' && (
                    <>
                        <p role="status" className="text-ink">
                            PDF ready
                            {pdfBlob ? `, ${formatSize(pdfBlob.size)}` : ''}
                        </p>
                        <button type="button" className="btn-primary min-h-12 w-full" onClick={onDownload}>
                            <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                            Download PDF
                        </button>
                    </>
                )}

                {status === 'error' && <ErrorSlip>Conversion failed. {error}</ErrorSlip>}

                <div className="border-t border-dashed border-gray-300 pt-4">
                    <AddFiles dropzone={dropzone} label="Choose another Word file" disabled={status === 'processing'} />
                </div>
            </div>
        </div>
    );
}
