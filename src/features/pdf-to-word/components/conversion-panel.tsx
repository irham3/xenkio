'use client';

import { useState } from 'react';
import {
    FileText,
    DownloadSimple,
    SpinnerGap,
    CheckCircle,
    WarningCircle,
    ArrowsClockwise,
    FileArrowDown,
} from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { ocrDownloadId } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { Choice } from '@/components/shared';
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
    onReset: () => void;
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
    onReset,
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
        <div className="mx-auto w-full max-w-3xl space-y-4">
            {/* File Info Card */}
            <div className="panel p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <FileText className="size-8 shrink-0 text-brand" weight="bold" />
                        <div className="min-w-0">
                            <h2 className="max-w-xs truncate text-lg font-semibold text-ink">{file.name}</h2>
                            <p className="font-mono text-sm text-gray-600">
                                {formatFileSize(file.size)} / {file.pageCount} {file.pageCount === 1 ? 'page' : 'pages'}
                            </p>
                        </div>
                    </div>

                    {!isProcessing && (
                        <Button variant="ghost" onClick={onReset}>
                            Change file
                        </Button>
                    )}
                </div>
            </div>

            {/* Main Action Area */}
            <div className="panel p-5 sm:p-8">
                {isInitializing && (
                    <div className="text-center py-8" role="status">
                        <SpinnerGap weight="bold" className="mx-auto mb-4 size-10 animate-spin text-brand" />
                        <h3 className="text-lg font-semibold text-ink mb-2">Starting the converter...</h3>
                        <p className="text-gray-600 text-sm">Loading the saved Python runtime and PDF libraries</p>
                    </div>
                )}

                {isReady && (
                    <div className="text-center">
                        <div className="max-w-md mx-auto mb-8">
                            <h3 className="text-lg font-semibold text-ink mb-2">Ready to convert</h3>
                            <div className="mb-4 flex justify-center">
                                <Choice
                                    legend="Output"
                                    name="pdf-to-word-mode"
                                    options={[
                                        ['layout', 'Exact layout'],
                                        ['flow', 'Editable text flow'],
                                    ]}
                                    value={mode}
                                    onChange={onModeChange}
                                />
                            </div>
                            <p className="text-gray-600 text-sm mb-6">
                                {mode === 'layout'
                                    ? 'Lines, boxes, colors and pictures stay where they are. Each line of text is its own text box. Works fully offline.'
                                    : 'Paragraphs and tables you can reflow. Colors, columns and vector graphics are not recreated.'}
                            </p>

                            {mode === 'flow' && (
                                <>
                                    <label className="flex min-h-11 cursor-pointer items-center justify-center gap-3 mb-2">
                                        <input
                                            type="checkbox"
                                            className="size-5 cursor-pointer accent-primary"
                                            checked={useOcr}
                                            onChange={(e) => setUseOcr(e.target.checked)}
                                        />
                                        <span className="text-sm font-medium text-gray-700 select-none">
                                            Use OCR for scanned pages (slower)
                                        </span>
                                    </label>
                                    {useOcr && (
                                        <label className="flex flex-wrap items-center justify-center gap-2 text-sm text-gray-600">
                                            Document language
                                            <select
                                                value={ocrLanguage}
                                                onChange={(e) => setOcrLanguage(e.target.value)}
                                                className="field w-auto text-sm"
                                            >
                                                {OCR_LANGUAGES.map((language) => (
                                                    <option key={language.value} value={language.value}>
                                                        {language.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                    )}
                                    <DownloadRows
                                        ids={['python-pdf', ...(useOcr ? [ocrDownloadId(ocrLanguage)] : [])]}
                                        className="mt-4 border-t border-dashed border-gray-200 pt-4 text-left"
                                    />
                                    {useOcr && !ocrSaved && (
                                        <p className="mt-2 text-xs text-gray-600">
                                            Scanned pages are read only after the language is downloaded.
                                        </p>
                                    )}
                                </>
                            )}
                        </div>

                        <Button size="lg" onClick={convert} disabled={mode === 'flow' && !engineSaved}>
                            <FileArrowDown weight="bold" className="w-5 h-5 mr-3" />
                            Convert to Word
                        </Button>
                    </div>
                )}

                {isProcessing && (
                    <div className="text-center py-8" role="status">
                        <div className="w-16 h-16 mx-auto mb-6 relative">
                            <div className="absolute inset-0 rounded-full border-4 border-gray-200"></div>
                            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                                <circle
                                    cx="32"
                                    cy="32"
                                    r="28"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    fill="none"
                                    className="text-brand"
                                    strokeDasharray={175.93}
                                    strokeDashoffset={175.93 * (1 - progress / 100)}
                                    strokeLinecap="round"
                                />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-sm font-semibold text-ink">{progress}%</span>
                            </div>
                        </div>

                        <h3 className="text-lg font-semibold text-ink mb-2">Converting your PDF...</h3>
                        <p className="text-gray-600 text-sm flex items-center justify-center gap-2">
                            <SpinnerGap weight="bold" className="w-4 h-4 animate-spin" />
                            The page may pause briefly
                        </p>
                    </div>
                )}

                {isCompleted && result && (
                    <div className="text-center py-4">
                        <CheckCircle className="mx-auto mb-4 size-12 text-success-600" weight="bold" />

                        <h3 className="text-lg font-semibold text-ink mb-2">Conversion complete</h3>
                        <p className="text-gray-600 text-sm mb-6">
                            Converted {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'}.
                        </p>
                        {result.unreadScannedPages > 0 && (
                            <p role="alert" className="text-sm text-error-600 mb-6 max-w-md mx-auto">
                                Pages without selectable text (likely scans): {result.unreadScannedPages}. Their text is
                                missing from this file. Choose the file again and turn on OCR to include it.
                            </p>
                        )}

                        {result.picturePages > 0 && (
                            <p role="status" className="text-sm text-gray-600 mb-6 max-w-md mx-auto">
                                Pages that are only a picture (likely scans): {result.picturePages}. They look right but
                                have no editable text. Use Editable text flow with OCR for those.
                            </p>
                        )}

                        <div className="flex flex-wrap items-center justify-center gap-3">
                            <Button size="lg" onClick={onDownload} className="px-8">
                                <DownloadSimple className="w-4 h-4 mr-2" weight="bold" />
                                Download Word file
                            </Button>
                            <Button variant="outline" size="lg" onClick={onReset}>
                                <ArrowsClockwise className="w-4 h-4 mr-2" weight="bold" />
                                Convert another
                            </Button>
                        </div>
                    </div>
                )}

                {isError && (
                    <div className="text-center py-4" role="alert">
                        <WarningCircle className="mx-auto mb-4 size-12 text-error-600" weight="bold" />

                        <h3 className="text-lg font-semibold text-ink mb-2">Conversion failed</h3>
                        <p className="text-gray-600 text-sm mb-6 max-w-md mx-auto">
                            {error || 'Something went wrong. Try again or use another PDF.'}
                        </p>

                        <div className="flex flex-wrap items-center justify-center gap-3">
                            <Button size="lg" onClick={convert}>
                                <ArrowsClockwise className="w-4 h-4 mr-2" weight="bold" />
                                Try again
                            </Button>
                            <Button variant="outline" size="lg" onClick={onReset}>
                                Choose different file
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
