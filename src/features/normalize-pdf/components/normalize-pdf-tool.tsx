'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { DriveLinkImport } from '@/components/shared';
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
import { BatchList } from '@/components/tools/batch-list';
import { PreviewDialog } from '@/components/tools/media-preview';
import { PdfCompare } from '@/components/tools/pdf-compare';
import type { BatchItem } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { useNormalizePdf } from '../hooks/use-normalize-pdf';
import {
    SIZE_PRESETS,
    buildNormalizedFilename,
    computePlacement,
    formatBytes,
    resolveTargetDimensions,
} from '../lib/normalize-utils';
import { destroyPdfPreview, loadPdfPreview } from '../lib/pdf-preview';
import type { NormalizeMode, NormalizeOptions, PageDimensions, PageOrientation, PdfFile } from '../types';
import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';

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
                const page = await getPdfPage(pdf, pageNumber);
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
                <FileText className="w-8 h-8 text-red-400" weight="bold" />
            </div>
        );
    }

    return (
        <div className="relative w-full h-full">
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10">
                    <SpinnerGap weight="bold" className="w-5 h-5 text-primary-700 animate-spin" />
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

interface PreviewPaneProps {
    file: File;
    targetDims: PageDimensions;
    mode: NormalizeMode;
}

/** Shows how the first file looks on the chosen page size; every file gets the same settings. */
function PreviewPane({ file, targetDims, mode }: PreviewPaneProps) {
    const [pdfFile, setPdfFile] = useState<PdfFile | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        let loaded: PdfFile | null = null;
        loadPdfPreview(file)
            .then((preview) => {
                if (cancelled) {
                    destroyPdfPreview(preview);
                    return;
                }
                loaded = preview;
                setPdfFile(preview);
            })
            .catch((error: unknown) => {
                if (!cancelled) setFailure(error instanceof Error ? error.message : 'Could not preview this PDF.');
            });
        return () => {
            cancelled = true;
            destroyPdfPreview(loaded);
        };
    }, [file]);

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
            <div className="flex min-h-[520px] items-center justify-center rounded-2xl border border-gray-200 bg-gray-100 p-6 text-sm text-gray-600">
                {failure ?? (
                    <span className="flex items-center gap-2">
                        <SpinnerGap weight="bold" className="size-5 animate-spin text-primary-700" />
                        Reading {file.name}...
                    </span>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <p className="truncate px-1 text-xs text-gray-600" title={pdfFile.name}>
                Preview of {pdfFile.name}, {pdfFile.pageCount} {pdfFile.pageCount === 1 ? 'page' : 'pages'}. Page{' '}
                {currentPage} is {Math.round(currentDims?.width || 0)} × {Math.round(currentDims?.height || 0)} pts and
                becomes {Math.round(targetDims.width)} × {Math.round(targetDims.height)} pts.
            </p>
            <div
                ref={containerRef}
                className="relative bg-gray-100 rounded-2xl border border-gray-200 overflow-hidden min-h-[520px] flex items-center justify-center p-6"
            >
                <div
                    className="theme-fixed bg-white border border-gray-300 shadow-soft relative overflow-hidden"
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
                        <CaretLeft weight="bold" className="w-4 h-4 text-ink" />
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
                        <CaretRight weight="bold" className="w-4 h-4 text-ink" />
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
    );
}

const DEFAULT_SIZE = 'a4';
const DEFAULT_ORIENTATION: PageOrientation = 'portrait';
const DEFAULT_MODE: NormalizeMode = 'fit';

export default function NormalizePdfTool() {
    const [selectedSize, setSelectedSize] = useState<string>(DEFAULT_SIZE);
    const [orientation, setOrientation] = useState<PageOrientation>(DEFAULT_ORIENTATION);
    const [mode, setMode] = useState<NormalizeMode>(DEFAULT_MODE);

    const targetDims = useMemo(() => resolveTargetDimensions(selectedSize, orientation), [selectedSize, orientation]);
    const options = useMemo<NormalizeOptions>(() => ({ targetSize: targetDims, mode }), [targetDims, mode]);
    const { items, add, start, reset, remove, retry, cancelOne, cancelAll, clear, isBusy, idleCount, done } =
        useNormalizePdf(options);

    // A result belongs to the settings that produced it.
    const changeSize = (value: string) => {
        setSelectedSize(value);
        reset();
    };
    const changeOrientation = (value: PageOrientation) => {
        setOrientation(value);
        reset();
    };
    const changeMode = (value: NormalizeMode) => {
        setMode(value);
        reset();
    };
    const resetSettings = () => {
        changeSize(DEFAULT_SIZE);
        setOrientation(DEFAULT_ORIENTATION);
        setMode(DEFAULT_MODE);
    };

    const {
        getRootProps,
        getInputProps,
        isDragActive,
        open: openFilePicker,
    } = useDropzone({
        onDrop: add,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: true,
        noClick: items.length > 0,
        noKeyboard: items.length > 0,
    });

    const renderDone = ({ file, result }: BatchItem<Blob>) => {
        if (!result) return null;
        const name = buildNormalizedFilename(file.name);
        return (
            <>
                <span className="min-w-0 flex-1 text-xs text-gray-700">{formatBytes(result.size)}</span>
                <PreviewDialog name={file.name}>
                    <PdfCompare before={file} after={result} layout="side" />
                </PreviewDialog>
                <Button
                    size="sm"
                    className="pointer-coarse:h-11"
                    variant="outline"
                    onClick={() => downloadAll([{ name, blob: result }], name)}
                >
                    <DownloadSimple className="mr-1.5 size-4" weight="bold" />
                    Download
                </Button>
            </>
        );
    };

    const handleDownloadAll = () =>
        downloadAll(
            done.flatMap(({ file, result }) =>
                result ? [{ name: buildNormalizedFilename(file.name), blob: result }] : [],
            ),
            'normalized-pdfs.zip',
        );

    if (items.length === 0) {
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
                                <UploadSimple
                                    className={cn(
                                        'w-8 h-8 transition-colors',
                                        isDragActive ? 'text-primary-600' : 'text-gray-500',
                                    )}
                                    weight="bold"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <p className="text-lg font-semibold text-ink">
                                    {isDragActive ? 'Drop your PDFs here' : 'Select PDF files'}
                                </p>
                                <p className="text-sm text-gray-600">
                                    Drag and drop as many PDFs as you like, or click to browse (processed locally)
                                </p>
                            </div>
                            <Button size="lg" type="button">
                                <Plus className="w-4 h-4 mr-2" weight="bold" />
                                Select PDF files
                            </Button>
                        </div>
                    </div>
                    <DriveLinkImport onFile={(file) => add([file])} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto text-center">
                    <div className="panel p-6 space-y-3">
                        <div className="w-11 h-11 bg-primary-100 rounded-xl flex items-center justify-center mx-auto text-primary-600">
                            <ArrowsOut className="w-5 h-5" weight="bold" />
                        </div>
                        <h2 className="text-base font-semibold text-ink">Uniform Page Size</h2>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Convert all pages to A4, A3, A5, Letter, Legal, or F4. Ideal for uneven scanned documents.
                        </p>
                    </div>
                    <div className="panel p-6 space-y-3">
                        <div className="w-11 h-11 bg-primary-100 rounded-xl flex items-center justify-center mx-auto text-primary-600">
                            <Layout className="w-5 h-5" weight="bold" />
                        </div>
                        <h2 className="text-base font-semibold text-ink">Live Scaling Preview</h2>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Preview Fit, Fill, Center, and Stretch placement in real time before downloading.
                        </p>
                    </div>
                    <div className="panel p-6 space-y-3">
                        <div className="w-11 h-11 bg-primary-100 rounded-xl flex items-center justify-center mx-auto text-primary-600">
                            <FileText className="w-5 h-5" weight="bold" />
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
        <div className="space-y-6" {...getRootProps()}>
            <input {...getInputProps()} />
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
                                    onChange={(e) => changeSize(e.target.value)}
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
                                    weight="bold"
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
                                        onClick={() => changeOrientation(dir)}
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
                                        onClick={() => changeMode(m.id)}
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
                            {activeModeHint && (
                                <p className="text-xs text-gray-500 leading-relaxed">{activeModeHint}</p>
                            )}
                        </div>

                        <div className="pt-4 border-t border-gray-200 flex flex-col gap-2.5">
                            {(idleCount > 0 || isBusy) && (
                                <Button className="w-full" size="lg" onClick={start} disabled={isBusy}>
                                    {isBusy ? (
                                        <>
                                            <SpinnerGap weight="bold" className="w-4 h-4 mr-2 animate-spin" />
                                            Normalizing...
                                        </>
                                    ) : (
                                        <>
                                            <ArrowsOut className="w-4 h-4 mr-2" weight="bold" />
                                            {idleCount === 1 ? 'Normalize 1 file' : `Normalize ${idleCount} files`}
                                        </>
                                    )}
                                </Button>
                            )}
                            {isBusy && (
                                <Button variant="outline" className="w-full" onClick={cancelAll}>
                                    Cancel all
                                </Button>
                            )}
                            <Button variant="outline" className="w-full" onClick={openFilePicker}>
                                <Plus className="w-4 h-4 mr-2" weight="bold" />
                                Add more files
                            </Button>
                            <Button variant="outline" className="w-full" onClick={resetSettings} disabled={isBusy}>
                                <ArrowCounterClockwise weight="bold" className="w-4 h-4 mr-2" />
                                Reset settings
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Live Preview Area */}
                <div className="lg:col-span-3">
                    <PreviewPane key={items[0].id} file={items[0].file} targetDims={targetDims} mode={mode} />
                </div>
            </div>

            <BatchList
                items={items}
                renderDone={renderDone}
                onRemove={remove}
                onRetry={retry}
                onCancel={cancelOne}
                onClear={clear}
                onDownloadAll={handleDownloadAll}
            />
        </div>
    );
}
