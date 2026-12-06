'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useDropzone } from 'react-dropzone';
import {
    UploadSimple,
    Plus,
    DownloadSimple,
    ArrowCounterClockwise,
    SpinnerGap,
    FileText,
    ArrowsOut,
    CaretDown,
    CaretLeft,
    CaretRight,
    Layout,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DriveLinkImport } from '@/components/shared';
import { toast } from 'sonner';
import { useNormalizePdf } from '../hooks/use-normalize-pdf';
import {
    SIZE_PRESETS,
    buildNormalizedFilename,
    computePlacement,
    formatBytes,
    isValidPdfFile,
    resolveTargetDimensions,
} from '../lib/normalize-utils';
import type { NormalizeMode, PageOrientation, PdfFile } from '../types';
import { getPdfjs } from '@/lib/pdf-worker';

const SCALING_MODES: { id: NormalizeMode; label: string; hint: string }[] = [
    { id: 'fit', label: 'Fit', hint: 'Scales content to fit inside the page while keeping aspect ratio.' },
    { id: 'fill', label: 'Fill', hint: 'Scales content to cover the entire page (may crop edges).' },
    { id: 'center', label: 'Center', hint: 'Centers original size content without scaling.' },
    { id: 'stretch', label: 'Stretch', hint: 'Stretches content to fill the exact page dimensions.' },
];

interface PdfCanvasProps {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDocument?: any;
    arrayBuffer: ArrayBuffer;
    pageNumber: number;
    scale: number;
}

function PdfCanvas({ pdfDocument, arrayBuffer, pageNumber, scale }: PdfCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        let isCancelled = false;

        const render = async () => {
            if (!canvasRef.current) return;

            if (renderTaskRef.current) {
                renderTaskRef.current.cancel();
                renderTaskRef.current = null;
            }

            await Promise.resolve();
            if (isCancelled) return;
            setIsLoading(true);
            setHasError(false);

            try {
                let pdf = pdfDocument;
                if (!pdf) {
                    const pdfjsLib = await getPdfjs();
                    const bufferCopy = arrayBuffer.slice(0);
                    pdf = await pdfjsLib.getDocument({ data: bufferCopy }).promise;
                }

                if (isCancelled) return;
                const page = await pdf.getPage(pageNumber);
                const canvas = canvasRef.current;
                if (!canvas || isCancelled) return;
                const context = canvas.getContext('2d');
                if (!context) return;

                const safeScale = Math.max(0.1, Math.min(scale, 4));
                const viewport = page.getViewport({ scale: safeScale });
                canvas.width = viewport.width;
                canvas.height = viewport.height;

                const renderTask = page.render({
                    canvasContext: context,
                    viewport,
                    canvas,
                });
                renderTaskRef.current = renderTask;
                await renderTask.promise;

                if (!isCancelled) {
                    setIsLoading(false);
                }
            } catch (error) {
                if (error instanceof Error && error.message.includes('Rendering cancelled')) return;
                console.error(`Failed to render PDF page ${pageNumber}:`, error);
                if (!isCancelled) {
                    setIsLoading(false);
                    setHasError(true);
                }
            }
        };

        render();

        return () => {
            isCancelled = true;
            if (renderTaskRef.current) {
                renderTaskRef.current.cancel();
                renderTaskRef.current = null;
            }
        };
    }, [pdfDocument, arrayBuffer, pageNumber, scale]);

    if (hasError) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-red-50">
                <FileText className="w-8 h-8 text-red-400" weight="duotone" />
            </div>
        );
    }

    return (
        <div className="relative w-full h-full">
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10">
                    <SpinnerGap className="w-5 h-5 text-primary-700 animate-spin" />
                </div>
            )}
            <canvas
                ref={canvasRef}
                className={cn(
                    'w-full h-full block theme-fixed bg-white transition-opacity duration-200',
                    isLoading ? 'opacity-0' : 'opacity-100',
                )}
            />
        </div>
    );
}

interface LazyThumbnailProps {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDocument?: any;
    arrayBuffer: ArrayBuffer;
    pageNumber: number;
    isActive: boolean;
    onSelect: () => void;
}

function LazyThumbnail({ pdfDocument, arrayBuffer, pageNumber, isActive, onSelect }: LazyThumbnailProps) {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const el = buttonRef.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '200px' },
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <button
            ref={buttonRef}
            type="button"
            onClick={onSelect}
            aria-label={`Preview page ${pageNumber}`}
            aria-pressed={isActive}
            className={cn(
                'relative shrink-0 w-20 h-28 rounded-xl overflow-hidden border-2 theme-fixed bg-white transition-colors',
                isActive ? 'border-primary-500 ring-2 ring-primary-100' : 'border-gray-200 hover:border-primary-300',
            )}
        >
            {isVisible ? (
                <PdfCanvas pdfDocument={pdfDocument} arrayBuffer={arrayBuffer} pageNumber={pageNumber} scale={0.3} />
            ) : (
                <div className="w-full h-full bg-gray-50 flex items-center justify-center text-xs text-gray-400 font-mono">
                    {pageNumber}
                </div>
            )}
            <span className="absolute inset-x-0 bottom-0 bg-solid/70 py-0.5 text-center text-[11px] font-mono font-medium text-white">
                {pageNumber}
            </span>
        </button>
    );
}

export default function NormalizePdfTool() {
    const { loadPdf, destroyPdf, normalizePdf, isProcessing } = useNormalizePdf();
    const [pdfFile, setPdfFile] = useState<PdfFile | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedSize, setSelectedSize] = useState<string>('a4');
    const [orientation, setOrientation] = useState<PageOrientation>('portrait');
    const [mode, setMode] = useState<NormalizeMode>('fit');
    const [isLoadingFile, setIsLoadingFile] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const pdfFileRef = useRef<PdfFile | null>(null);
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        pdfFileRef.current = pdfFile;
    }, [pdfFile]);

    useEffect(() => {
        return () => {
            destroyPdf(pdfFileRef.current);
        };
    }, [destroyPdf]);

    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (entry) {
                setContainerSize({
                    width: entry.contentRect.width,
                    height: entry.contentRect.height,
                });
            }
        });

        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [pdfFile]);

    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            const file = acceptedFiles[0];
            if (!file) return;

            if (!isValidPdfFile(file)) {
                toast.error('Please upload a valid PDF file');
                return;
            }

            setIsLoadingFile(true);
            try {
                const loaded = await loadPdf(file);
                destroyPdf(pdfFileRef.current);
                setPdfFile(loaded);
                setCurrentPage(1);
            } catch (err) {
                console.error(err);
                const message = err instanceof Error ? err.message : 'Failed to load PDF';
                toast.error(message);
            } finally {
                setIsLoadingFile(false);
            }
        },
        [loadPdf, destroyPdf],
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    const targetDims = useMemo(() => resolveTargetDimensions(selectedSize, orientation), [selectedSize, orientation]);

    const handleDownload = useCallback(async () => {
        if (!pdfFile) return;

        try {
            const blob = await normalizePdf(pdfFile, {
                targetSize: targetDims,
                mode,
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = buildNormalizedFilename(pdfFile.name);
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success('Normalized PDF downloaded');
        } catch (error) {
            console.error('Normalization failed:', error);
            toast.error('Failed to normalize PDF. Please try again.');
        }
    }, [pdfFile, targetDims, mode, normalizePdf]);

    const handleReset = useCallback(() => {
        destroyPdf(pdfFileRef.current);
        setPdfFile(null);
        setCurrentPage(1);
        setSelectedSize('a4');
        setOrientation('portrait');
        setMode('fit');
    }, [destroyPdf]);

    const currentDims = pdfFile?.pageDimensions[currentPage - 1];

    // Calculate target paper frame size in CSS pixels inside the preview stage
    const frameLayout = useMemo(() => {
        if (containerSize.width <= 0 || containerSize.height <= 0) {
            return { frameWidth: 0, frameHeight: 0, placement: { x: 0, y: 0, width: 0, height: 0 }, canvasScale: 1 };
        }

        const padding = 48;
        const availW = Math.max(120, containerSize.width - padding);
        const availH = Math.max(120, containerSize.height - padding);
        const frameScale = Math.min(availW / targetDims.width, availH / targetDims.height);

        const frameWidth = targetDims.width * frameScale;
        const frameHeight = targetDims.height * frameScale;

        const srcW = currentDims?.width ?? targetDims.width;
        const srcH = currentDims?.height ?? targetDims.height;

        const placement = computePlacement(srcW * frameScale, srcH * frameScale, frameWidth, frameHeight, mode);

        const canvasScale = Math.max(0.5, (placement.width / Math.max(1, srcW)) * 2);

        return { frameWidth, frameHeight, placement, canvasScale };
    }, [containerSize, targetDims, currentDims, mode]);

    if (!pdfFile) {
        return (
            <div className="space-y-12">
                <div className="w-full max-w-4xl mx-auto">
                    <div
                        {...getRootProps()}
                        className={cn(
                            'dropzone relative border-2 border-dashed rounded-2xl p-12 sm:p-16 cursor-pointer bg-surface',
                            isDragActive
                                ? 'border-primary-500 bg-primary-50'
                                : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50',
                        )}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center justify-center text-center space-y-5">
                            <div
                                className={cn(
                                    'w-16 h-16 rounded-2xl flex items-center justify-center transition-colors',
                                    isDragActive ? 'bg-primary-100' : 'bg-gray-100',
                                )}
                            >
                                {isLoadingFile ? (
                                    <SpinnerGap className="w-8 h-8 text-primary-600 animate-spin" />
                                ) : (
                                    <UploadSimple
                                        className={cn(
                                            'w-8 h-8 transition-colors',
                                            isDragActive ? 'text-primary-600' : 'text-gray-500',
                                        )}
                                        weight="duotone"
                                    />
                                )}
                            </div>
                            <div className="space-y-1.5">
                                <p className="text-lg font-semibold text-ink">
                                    {isLoadingFile
                                        ? 'Reading PDF...'
                                        : isDragActive
                                          ? 'Drop your PDF here'
                                          : 'Select PDF file'}
                                </p>
                                <p className="text-sm text-gray-600">
                                    Drag and drop a PDF here, or click to browse. Processed locally.
                                </p>
                            </div>
                            <Button size="lg" type="button" disabled={isLoadingFile}>
                                <Plus className="w-4 h-4 mr-2" weight="duotone" />
                                Select PDF file
                            </Button>
                        </div>
                    </div>
                    <DriveLinkImport onFile={(file) => void onDrop([file])} disabled={isLoadingFile} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto text-center">
                    <div className="panel p-6 space-y-3">
                        <div className="w-11 h-11 bg-primary-100 rounded-xl flex items-center justify-center mx-auto text-primary-600">
                            <ArrowsOut className="w-5 h-5" weight="duotone" />
                        </div>
                        <h2 className="text-base font-semibold text-ink">Uniform Page Size</h2>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Convert all pages to A4, A3, A5, Letter, Legal, or F4. Ideal for uneven scanned documents.
                        </p>
                    </div>
                    <div className="panel p-6 space-y-3">
                        <div className="w-11 h-11 bg-primary-100 rounded-xl flex items-center justify-center mx-auto text-primary-600">
                            <Layout className="w-5 h-5" weight="duotone" />
                        </div>
                        <h2 className="text-base font-semibold text-ink">Live Scaling Preview</h2>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Preview Fit, Fill, Center, and Stretch placement in real time before downloading.
                        </p>
                    </div>
                    <div className="panel p-6 space-y-3">
                        <div className="w-11 h-11 bg-primary-100 rounded-xl flex items-center justify-center mx-auto text-primary-600">
                            <FileText className="w-5 h-5" weight="duotone" />
                        </div>
                        <h2 className="text-base font-semibold text-ink">100% Browser-Based</h2>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Pages are normalized locally in your browser. Your documents are never uploaded anywhere.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    const activeModeHint = SCALING_MODES.find((m) => m.id === mode)?.hint;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Sidebar Controls */}
            <div className="lg:col-span-1 space-y-5">
                <div className="panel p-5 space-y-5">
                    <h2 className="text-sm font-semibold text-ink">Output settings</h2>

                    <div className="space-y-2">
                        <label htmlFor="target-page-size" className="text-sm font-medium text-gray-700 block">
                            Target page size
                        </label>
                        <div className="relative">
                            <select
                                id="target-page-size"
                                value={selectedSize}
                                onChange={(e) => setSelectedSize(e.target.value)}
                                className="field w-full appearance-none pr-9 cursor-pointer"
                            >
                                {SIZE_PRESETS.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                            <CaretDown
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                                weight="duotone"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <span className="text-sm font-medium text-gray-700 block">Orientation</span>
                        <div className="grid grid-cols-2 gap-2">
                            {(['portrait', 'landscape'] as PageOrientation[]).map((dir) => (
                                <button
                                    key={dir}
                                    type="button"
                                    aria-pressed={orientation === dir}
                                    onClick={() => setOrientation(dir)}
                                    className={cn(
                                        'px-3 py-2 text-xs font-medium rounded-xl border transition-colors capitalize min-h-[40px]',
                                        orientation === dir
                                            ? 'bg-primary-50 border-primary-500 text-primary-700'
                                            : 'bg-surface border-gray-200 text-gray-600 hover:border-gray-300',
                                    )}
                                >
                                    {dir}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <span className="text-sm font-medium text-gray-700 block">Content scaling</span>
                        <div className="grid grid-cols-2 gap-2">
                            {SCALING_MODES.map((m) => (
                                <button
                                    key={m.id}
                                    type="button"
                                    aria-pressed={mode === m.id}
                                    onClick={() => setMode(m.id)}
                                    className={cn(
                                        'px-3 py-2 text-xs font-medium rounded-xl border transition-colors min-h-[40px]',
                                        mode === m.id
                                            ? 'bg-primary-50 border-primary-500 text-primary-700'
                                            : 'bg-surface border-gray-200 text-gray-600 hover:border-gray-300',
                                    )}
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                        {activeModeHint && <p className="text-xs text-gray-500 leading-relaxed">{activeModeHint}</p>}
                    </div>

                    <div className="pt-4 border-t border-gray-200 flex flex-col gap-2.5">
                        <Button className="w-full" size="lg" onClick={handleDownload} disabled={isProcessing}>
                            {isProcessing ? (
                                <>
                                    <SpinnerGap className="w-4 h-4 mr-2 animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <DownloadSimple className="w-4 h-4 mr-2" weight="bold" />
                                    Normalize &amp; Download
                                </>
                            )}
                        </Button>
                        <Button variant="outline" className="w-full" onClick={handleReset} disabled={isProcessing}>
                            <ArrowCounterClockwise className="w-4 h-4 mr-2" />
                            Reset
                        </Button>
                    </div>
                </div>

                {/* File Info Card */}
                <div className="panel p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary-600" weight="duotone" />
                        File information
                    </h3>
                    <dl className="space-y-2 text-xs">
                        <div className="flex justify-between gap-3">
                            <dt className="text-gray-600 shrink-0">Filename</dt>
                            <dd className="text-ink font-medium truncate">{pdfFile.name}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-gray-600">File size</dt>
                            <dd className="text-ink font-mono">{formatBytes(pdfFile.size)}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-gray-600">Total pages</dt>
                            <dd className="text-ink font-mono">{pdfFile.pageCount}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-gray-600">Original page</dt>
                            <dd className="text-ink font-mono">
                                {Math.round(currentDims?.width || 0)} × {Math.round(currentDims?.height || 0)} pts
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-gray-600">Target output</dt>
                            <dd className="text-primary-700 font-mono font-medium">
                                {Math.round(targetDims.width)} × {Math.round(targetDims.height)} pts
                            </dd>
                        </div>
                    </dl>
                </div>
            </div>

            {/* Live Preview Area */}
            <div className="lg:col-span-3 space-y-4 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                <div
                    ref={containerRef}
                    className="relative bg-gray-100 rounded-2xl border border-gray-200 overflow-hidden min-h-[520px] flex items-center justify-center p-6"
                >
                    <div
                        className="theme-fixed bg-white border border-gray-300 shadow-sm relative overflow-hidden"
                        style={{
                            width: frameLayout.frameWidth,
                            height: frameLayout.frameHeight,
                        }}
                    >
                        <div
                            className="absolute"
                            style={{
                                left: frameLayout.placement.x,
                                top: frameLayout.placement.y,
                                width: frameLayout.placement.width,
                                height: frameLayout.placement.height,
                            }}
                        >
                            <PdfCanvas
                                pdfDocument={pdfFile.pdfDocument}
                                arrayBuffer={pdfFile.arrayBuffer}
                                pageNumber={currentPage}
                                scale={frameLayout.canvasScale}
                            />
                        </div>
                    </div>
                </div>

                {/* Page Navigation Toolbar */}
                <div className="flex items-center justify-between gap-4 px-1">
                    <span className="text-xs text-gray-500">
                        Live preview reflects target page size, orientation, and scaling
                    </span>
                    <div className="flex items-center gap-2 bg-surface border border-gray-200 rounded-full px-3 py-1.5">
                        <button
                            type="button"
                            aria-label="Previous page"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-1.5 hover:bg-gray-100 rounded-full disabled:opacity-30 transition-colors"
                        >
                            <CaretLeft className="w-4 h-4 text-ink" />
                        </button>
                        <span className="text-xs font-mono font-medium text-ink min-w-[84px] text-center">
                            Page {currentPage} / {pdfFile.pageCount}
                        </span>
                        <button
                            type="button"
                            aria-label="Next page"
                            onClick={() => setCurrentPage((p) => Math.min(pdfFile.pageCount, p + 1))}
                            disabled={currentPage === pdfFile.pageCount}
                            className="p-1.5 hover:bg-gray-100 rounded-full disabled:opacity-30 transition-colors"
                        >
                            <CaretRight className="w-4 h-4 text-ink" />
                        </button>
                    </div>
                </div>

                {/* Lazy Thumbnails Strip */}
                {pdfFile.pageCount > 1 && (
                    <div className="flex gap-3 overflow-x-auto pb-2 px-1">
                        {Array.from({ length: pdfFile.pageCount }).map((_, i) => (
                            <LazyThumbnail
                                key={i}
                                pdfDocument={pdfFile.pdfDocument}
                                arrayBuffer={pdfFile.arrayBuffer}
                                pageNumber={i + 1}
                                isActive={currentPage === i + 1}
                                onSelect={() => setCurrentPage(i + 1)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
