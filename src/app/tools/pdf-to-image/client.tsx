'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, X, DownloadSimple, ArrowsClockwise, Image as ImageIcon, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { saveAs } from 'file-saver';
import { PdfDropper } from '@/features/pdf-to-image/components/pdf-dropper';
import { ConversionControls } from '@/features/pdf-to-image/components/conversion-controls';
import { ImagePreviewGrid } from '@/features/pdf-to-image/components/image-preview-grid';
import { usePdfToImage } from '@/features/pdf-to-image/hooks/use-pdf-to-image';
import { ConversionOptions } from '@/features/pdf-to-image/types';

export default function PdfToImageClient() {
    const [file, setFile] = useState<File | null>(null);
    const [options, setOptions] = useState<ConversionOptions>({
        scale: 1.5, // High quality default
        format: 'jpg',
        quality: 0.92,
        pageRange: ''
    });

    const { convert, result, status, progress, reset, error } = usePdfToImage();

    const handleFileSelect = (selectedFile: File) => {
        setFile(selectedFile);
        setOptions(current => ({ ...current, pageRange: '' }));
        reset();
    };

    const handleRemoveFile = () => {
        setFile(null);
        reset();
    };

    const handleConvert = () => {
        if (file) {
            convert(file, options);
        }
    };

    const handleDownloadZip = () => {
        if (result) {
            saveAs(result.zipBlob, result.zipFileName);
        }
    };

    return (
        <div className="w-full">
            <AnimatePresence mode="wait">
                {!file ? (
                    <motion.div
                        key="uploader"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="mx-auto max-w-3xl"
                    >
                        <PdfDropper onFileSelect={handleFileSelect} />
                    </motion.div>
                ) : (
                    <motion.div
                        key="workspace"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col-reverse lg:flex-row gap-6 items-start"
                    >
                        {/* LEFT COLUMN: Main Content */}
                        <div className="flex-1 w-full min-w-0 space-y-6">
                            {/* File Info Card */}
                            <div className="panel flex items-center justify-between gap-4 p-4">
                                <div className="flex items-center gap-4 min-w-0">
                                    <FileText className="size-8 shrink-0 text-primary" weight="duotone"/>
                                    <div className="min-w-0">
                                        <h2 className="font-semibold text-ink truncate pr-2" title={file.name}>
                                            {file.name}
                                        </h2>
                                        <div className="flex items-center gap-2 font-mono text-sm text-gray-600">
                                            <span>{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                                            <span aria-hidden="true">/</span>
                                            <span>PDF</span>
                                        </div>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleRemoveFile}
                                    className="text-gray-500 hover:text-error-600 hover:bg-error-50 shrink-0"
                                    aria-label={status === 'processing' ? 'Cancel and remove file' : 'Remove file'}
                                >
                                    <X className="w-4 h-4"  weight="duotone"/>
                                </Button>
                            </div>

                            {/* Error Message */}
                            <AnimatePresence>
                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        role="alert"
                                        className="p-4 bg-error-50 text-error-600 rounded-xl border border-error-100 text-sm font-medium"
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-error-500" />
                                            {error}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* PREVIEW AREA */}
                            <div className="panel min-h-100 p-4 sm:p-6">
                                <div className="flex items-center gap-2 mb-6">
                                    <ImageIcon className="w-5 h-5 text-gray-500" aria-hidden="true" />
                                    <h2 className="font-semibold text-ink">Preview</h2>
                                </div>

                                <AnimatePresence mode="wait">
                                    {status === 'processing' ? (
                                        <motion.div
                                            key="processing"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="h-75 flex flex-col items-center justify-center text-center p-8 rounded-xl"
                                        >
                                            <SpinnerGap className="mb-4 size-8 animate-spin text-primary" />
                                            <h3 className="text-lg font-semibold text-ink">Converting PDF...</h3>
                                        </motion.div>
                                    ) : status === 'completed' && result ? (
                                        <motion.div
                                            key="results"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="space-y-6"
                                        >
                                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-success-50 p-4 rounded-xl border border-success-100">
                                                <div className="flex items-center gap-3 text-success-700">
                                                    <ArrowsClockwise className="size-5 shrink-0 text-success-700" weight="duotone"/>
                                                    <div>
                                                        <h3 className="text-sm font-semibold">Conversion complete</h3>
                                                        <p className="text-xs">{result.images.length} {result.images.length === 1 ? 'image' : 'images'} ready</p>
                                                    </div>
                                                </div>
                                                <Button
                                                    onClick={handleDownloadZip}
                                                    className="w-full sm:w-auto"
                                                >
                                                    <DownloadSimple className="w-3.5 h-3.5 mr-2"  weight="duotone"/>
                                                    Download ZIP
                                                </Button>
                                            </div>
                                            <ImagePreviewGrid images={result.images} />
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="placeholder"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="h-75 flex flex-col items-center justify-center text-center p-8"
                                        >
                                            <ImageIcon className="mb-3 size-10 text-gray-500" aria-hidden="true" />
                                            <h3 className="mb-1 font-semibold text-ink">Ready to convert</h3>
                                            <p className="text-sm text-gray-600 max-w-xs">
                                                Adjust your settings in the sidebar and click Convert to see image previews here.
                                            </p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* RIGHT COLUMN: Sidebar Settings */}
                        <div className="w-full lg:w-85 shrink-0 lg:sticky lg:top-24">
                            <ConversionControls
                                options={options}
                                onChange={setOptions}
                                disabled={status === 'processing'}
                                onConvert={handleConvert}
                                isProcessing={status === 'processing'}
                                progress={progress}
                                converted={status === 'completed'}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
