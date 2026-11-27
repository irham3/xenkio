"use client"

import { useState } from 'react';
import { FileText, DownloadSimple, SpinnerGap, CheckCircle, WarningCircle, ArrowsClockwise, FileArrowDown, ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button"
import { PdfFile, ConversionResult, ConversionStatus } from "../types"

interface ConversionPanelProps {
    file: PdfFile
    status: ConversionStatus
    progress: number
    error: string | null
    result: ConversionResult | null
    onConvert: (ocrLanguages: string | null) => void
    onDownload: () => void
    onReset: () => void
}

const OCR_LANGUAGES = [
    { value: 'ind+eng', label: 'Indonesian + English' },
    { value: 'eng', label: 'English' },
    { value: 'spa+eng', label: 'Spanish' },
    { value: 'fra+eng', label: 'French' },
    { value: 'deu+eng', label: 'German' },
    { value: 'rus+eng', label: 'Russian' },
    { value: 'ara+eng', label: 'Arabic' },
    { value: 'hin+eng', label: 'Hindi' },
    { value: 'chi_sim+eng', label: 'Chinese (Simplified)' },
    { value: 'jpn+eng', label: 'Japanese' },
    { value: 'kor+eng', label: 'Korean' },
];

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
    onConvert,
    onDownload,
    onReset
}: ConversionPanelProps) {
    const isReady = status === 'ready';
    const isInitializing = status === 'loading';
    const isProcessing = status === 'processing';
    const isCompleted = status === 'completed';
    const isError = status === 'error';

    const [useOcr, setUseOcr] = useState(false);
    const [ocrLanguage, setOcrLanguage] = useState(OCR_LANGUAGES[0].value);
    const convert = () => onConvert(useOcr ? ocrLanguage : null);

    return (
        <div className="w-full max-w-4xl mx-auto">
            {/* File Info Card */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-error-50 rounded-xl flex items-center justify-center shrink-0">
                            <FileText className="w-7 h-7 text-error-500"  weight="duotone"/>
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-lg font-semibold text-gray-900 truncate max-w-xs">
                                {file.name}
                            </h3>
                            <p className="text-sm text-gray-500">
                                {formatFileSize(file.size)} • {file.pageCount} {file.pageCount === 1 ? 'page' : 'pages'}
                            </p>
                        </div>
                    </div>

                    {!isProcessing && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onReset}
                            className="text-gray-500 hover:text-gray-700"
                        >
                            Change file
                        </Button>
                    )}
                </div>
            </div>

            {/* Conversion Arrow */}
            {(isReady || isInitializing) && (
                <div className="flex items-center justify-center gap-6 mb-6">
                    <div className="flex items-center gap-3 px-4 py-2 bg-error-50 rounded-lg">
                        <FileText className="w-5 h-5 text-error-500"  weight="duotone"/>
                        <span className="font-medium text-gray-700">PDF</span>
                    </div>
                    <ArrowRight className="w-6 h-6 text-gray-400"  weight="duotone"/>
                    <div className="flex items-center gap-3 px-4 py-2 bg-primary-50 rounded-lg">
                        <FileArrowDown className="w-5 h-5 text-primary-600" />
                        <span className="font-medium text-gray-700">DOCX</span>
                    </div>
                </div>
            )}

            {/* Main Action Area */}
            <div className="bg-white border border-gray-200 rounded-xl p-8">
                {isInitializing && (
                    <div className="text-center py-8" role="status">
                        <div className="w-16 h-16 mx-auto mb-6 relative">
                            <SpinnerGap className="w-16 h-16 animate-spin text-primary-500" />
                        </div>
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">
                            Loading converter...
                        </h4>
                        <p className="text-gray-500 text-sm">
                            Downloading the Python runtime and PDF libraries. Your file is not uploaded.
                        </p>
                    </div>
                )}

                {isReady && (
                    <div className="text-center">
                        <div className="max-w-md mx-auto mb-8">
                            <h4 className="text-lg font-semibold text-gray-900 mb-2">
                                Ready to Convert
                            </h4>
                            <p className="text-gray-500 text-sm mb-6">
                                Text, <strong>bold</strong>, <em>italic</em>, font sizes and tables are carried over to Word.
                            </p>
                            
                            <label className="flex items-center justify-center gap-3 mb-4 cursor-pointer group">
                                <div className="relative flex items-center">
                                    <input 
                                        type="checkbox" 
                                        className="w-5 h-5 border-2 border-gray-300 rounded cursor-pointer text-primary-600 focus:ring-primary-500"
                                        checked={useOcr}
                                        onChange={(e) => setUseOcr(e.target.checked)}
                                    />
                                </div>
                                <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 select-none">
                                    Use OCR for scanned pages (slower)
                                </span>
                            </label>
                            {useOcr && (
                                <label className="flex items-center justify-center gap-2 text-sm text-gray-600">
                                    Document language
                                    <select
                                        value={ocrLanguage}
                                        onChange={(e) => setOcrLanguage(e.target.value)}
                                        className="border border-gray-200 bg-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                    >
                                        {OCR_LANGUAGES.map((language) => (
                                            <option key={language.value} value={language.value}>{language.label}</option>
                                        ))}
                                    </select>
                                </label>
                            )}
                        </div>

                        <Button
                            size="lg"
                            className="px-12 py-6 text-base h-auto"
                            onClick={convert}
                        >
                            <FileArrowDown className="w-5 h-5 mr-3" />
                            Convert to Word
                        </Button>
                    </div>
                )}

                {isProcessing && (
                    <div className="text-center py-8" role="status">
                        <div className="w-16 h-16 mx-auto mb-6 relative">
                            <div className="absolute inset-0 rounded-full border-4 border-gray-100"></div>
                            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                                <circle
                                    cx="32"
                                    cy="32"
                                    r="28"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    fill="none"
                                    className="text-primary-500"
                                    strokeDasharray={175.93}
                                    strokeDashoffset={175.93 * (1 - progress / 100)}
                                    strokeLinecap="round"
                                />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-sm font-semibold text-gray-900">{progress}%</span>
                            </div>
                        </div>

                        <h4 className="text-lg font-semibold text-gray-900 mb-2">
                            Converting your PDF...
                        </h4>
                        <p className="text-gray-500 text-sm flex items-center justify-center gap-2">
                            <SpinnerGap className="w-4 h-4 animate-spin" />
                            Extracting text, tables and styles. The page may pause briefly.
                        </p>
                    </div>
                )}

                {isCompleted && result && (
                    <div className="text-center py-4">
                        <div className="w-16 h-16 mx-auto mb-6 bg-success-50 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-8 h-8 text-success-500"  weight="duotone"/>
                        </div>

                        <h4 className="text-lg font-semibold text-gray-900 mb-2">
                            Conversion Complete!
                        </h4>
                        <p className="text-gray-500 text-sm mb-6">
                            Converted {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'}.
                        </p>
                        {result.unreadScannedPages > 0 && (
                            <p role="alert" className="text-sm text-error-600 mb-6 max-w-md mx-auto">
                                Pages without selectable text (likely scans): {result.unreadScannedPages}. Their text
                                is missing from this file. Choose the file again and turn on OCR to include it.
                            </p>
                        )}

                        <div className="flex items-center justify-center gap-4">
                            <Button
                                size="lg"
                                onClick={onDownload}
                                className="px-8"
                            >
                                <DownloadSimple className="w-4 h-4 mr-2"  weight="duotone"/>
                                Download Word File
                            </Button>
                            <Button
                                variant="outline"
                                size="lg"
                                onClick={onReset}
                            >
                                <ArrowsClockwise className="w-4 h-4 mr-2"  weight="duotone"/>
                                Convert Another
                            </Button>
                        </div>
                    </div>
                )}

                {isError && (
                    <div className="text-center py-4" role="alert">
                        <div className="w-16 h-16 mx-auto mb-6 bg-error-50 rounded-full flex items-center justify-center">
                            <WarningCircle className="w-8 h-8 text-error-500"  weight="duotone"/>
                        </div>

                        <h4 className="text-lg font-semibold text-gray-900 mb-2">
                            Conversion Failed
                        </h4>
                        <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">
                            {error || "An unexpected error occurred. Please try again or use a different PDF file."}
                        </p>

                        <div className="flex items-center justify-center gap-4">
                            <Button
                                size="lg"
                                onClick={convert}
                            >
                                <ArrowsClockwise className="w-4 h-4 mr-2"  weight="duotone"/>
                                Try Again
                            </Button>
                            <Button
                                variant="outline"
                                size="lg"
                                onClick={onReset}
                            >
                                Choose Different File
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Info Note */}
            {(isReady || isInitializing) && (
                <div className="mt-6 p-4 bg-gray-50 border border-gray-100 rounded-xl">
                    <p className="text-xs text-gray-500 leading-relaxed">
                        <span className="font-semibold text-gray-600">What gets preserved:</span> text, bold, italic, font names and sizes, tables, page size, and most images (they may move).{' '}
                        <span className="font-semibold text-gray-600">Not recreated:</span> text colors, heading styles, columns and vector graphics; each line becomes its own paragraph.{' '}
                        Your PDF stays on this device. The converter and OCR language data are downloaded from a public CDN.
                    </p>
                </div>
            )}
        </div>
    );
}
