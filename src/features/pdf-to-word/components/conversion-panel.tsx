'use client';

import { useState } from 'react';
import { DownloadSimple, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { ErrorSlip, Choices } from '@/components/tools/spread';
import { AddFiles } from '@/components/tools/start-sheet';
import { Progress } from '@/components/ui/progress';
import { FirstPage } from '@/components/tools/first-page';
import { ocrDownloadId } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import type { useDropzone } from '@/lib/file-drop';
import { PdfFile, ConversionResult, ConversionStatus, ConversionMode } from '../types';
import { OCR_LANGUAGES } from '../utils/ocr';

interface ConversionPanelProps {
    file: PdfFile;
    status: ConversionStatus;
    progress: number;
    error: string | null;
    result: ConversionResult | null;
    mode: ConversionMode;
    onModeChange: (mode: ConversionMode) => void;
    onConvert: (ocrLanguages: string | null) => void;
    onDownload: () => void;
    dropzone: ReturnType<typeof useDropzone>;
}

function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function ConversionPanel({
    file,
    status,
    progress,
    error,
    result,
    mode,
    onModeChange,
    onConvert,
    onDownload,
    dropzone,
}: ConversionPanelProps) {
    const isReady = status === 'ready';
    const isInitializing = status === 'loading';
    const isProcessing = status === 'processing';
    const isCompleted = status === 'completed';
    const isError = status === 'error';

    const [useOcr, setUseOcr] = useState(false);
    const [ocrLanguage, setOcrLanguage] = useState(OCR_LANGUAGES[0].value);
    const engineSaved = useDownloaded('python-pdf');
    const ocrSaved = useDownloaded(ocrDownloadId(ocrLanguage));
    // Without the language data scanned pages are left unread, and the result says how many.
    const convert = () => onConvert(mode === 'flow' && useOcr && ocrSaved ? ocrLanguage : null);

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_22rem]">
            <FirstPage file={file.file} className="mx-auto" />

            <div className="tool-side space-y-5">
                <div>
                    <h2 className="text-xl font-semibold break-words text-ink">{file.name}</h2>
                    <p className="text-gray-600 tabular-nums">
                        {formatFileSize(file.size)}, {file.pageCount} {file.pageCount === 1 ? 'page' : 'pages'}
                    </p>
                </div>

                {isInitializing && (
                    <div role="status" className="flex items-start gap-3">
                        <SpinnerGap weight="bold" className="mt-1 size-5 shrink-0 animate-spin text-brand" />
                        <p className="text-ink">
                            Starting the converter
                            <span className="block text-gray-600">
                                Loading the saved Python runtime and PDF libraries
                            </span>
                        </p>
                    </div>
                )}

                {isReady && (
                    <>
                        <Choices<ConversionMode>
                            legend="Output"
                            showLegend
                            name="pdf-to-word-mode"
                            options={[
                                { value: 'layout', label: 'Exact layout' },
                                { value: 'flow', label: 'Editable text flow' },
                            ]}
                            value={mode}
                            onChange={onModeChange}
                        />
                        <p className="text-gray-600">
                            {mode === 'layout'
                                ? 'Lines, boxes, colors and pictures stay where they are. Each line of text is its own text box. Works fully offline.'
                                : 'Paragraphs and tables you can reflow. Colors, columns and vector graphics are not recreated.'}
                        </p>

                        {mode === 'flow' && (
                            <div className="space-y-3 border-t border-dashed border-gray-300 pt-4">
                                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                                    <input
                                        type="checkbox"
                                        className="size-[1.125rem] shrink-0 cursor-pointer accent-primary"
                                        checked={useOcr}
                                        onChange={(e) => setUseOcr(e.target.checked)}
                                    />
                                    <span className="text-ink select-none">Use OCR for scanned pages (slower)</span>
                                </label>
                                {useOcr && (
                                    <label className="flex flex-wrap items-center gap-3 text-ink">
                                        Document language
                                        <select
                                            value={ocrLanguage}
                                            onChange={(e) => setOcrLanguage(e.target.value)}
                                            className="field w-auto"
                                        >
                                            {OCR_LANGUAGES.map((language) => (
                                                <option key={language.value} value={language.value}>
                                                    {language.label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                )}
                                <DownloadRows ids={['python-pdf', ...(useOcr ? [ocrDownloadId(ocrLanguage)] : [])]} />
                                {useOcr && !ocrSaved && (
                                    <p className="text-[0.9375rem] text-gray-600">
                                        Scanned pages are read only after the language is downloaded.
                                    </p>
                                )}
                            </div>
                        )}

                        <button
                            type="button"
                            className="btn-primary min-h-12 w-full"
                            onClick={convert}
                            disabled={mode === 'flow' && !engineSaved}
                        >
                            Convert to Word
                        </button>
                    </>
                )}

                {isProcessing && (
                    <div className="space-y-2" role="status">
                        <p className="flex justify-between text-ink">
                            <span>Converting your PDF</span>
                            <span className="tabular-nums">{progress}%</span>
                        </p>
                        <Progress value={progress} className="h-2" aria-label="Conversion progress" />
                        <p className="text-gray-600">The page may pause briefly</p>
                    </div>
                )}

                {isCompleted && result && (
                    <>
                        <p className="text-ink">
                            Converted {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'}
                        </p>
                        {result.unreadScannedPages > 0 && (
                            <p role="alert" className="text-error-600">
                                Pages without selectable text (likely scans): {result.unreadScannedPages}. Their text is
                                missing from this file. Choose the file again and turn on OCR to include it.
                            </p>
                        )}
                        {result.picturePages > 0 && (
                            <p role="status" className="text-gray-600">
                                Pages that are only a picture (likely scans): {result.picturePages}. They look right but
                                have no editable text. Use Editable text flow with OCR for those.
                            </p>
                        )}
                        <button type="button" className="btn-primary min-h-12 w-full" onClick={onDownload}>
                            <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                            Download Word file
                        </button>
                    </>
                )}

                {isError && (
                    <>
                        <ErrorSlip>
                            Conversion failed. {error || 'Something went wrong. Try again or use another PDF.'}
                        </ErrorSlip>
                        <button type="button" className="btn-primary min-h-12 w-full" onClick={convert}>
                            Try again
                        </button>
                    </>
                )}

                <div className="border-t border-dashed border-gray-300 pt-4">
                    <AddFiles dropzone={dropzone} label="Choose another PDF" disabled={isProcessing} />
                </div>
            </div>
        </div>
    );
}
