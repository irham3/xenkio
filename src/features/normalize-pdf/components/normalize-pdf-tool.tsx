'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { Choices } from '@/components/tools/spread';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { NormalizeScene } from './normalize-scene';
import { DownloadSimple, SpinnerGap, FileText, CaretLeft, CaretRight } from '@phosphor-icons/react/dist/ssr';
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
            <div className="flex h-full w-full items-center justify-center bg-error-50">
                <FileText className="size-8 text-error-600" weight="bold" />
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
                'theme-fixed relative h-28 w-20 shrink-0 overflow-hidden bg-white shadow-soft',
                isActive && 'outline-4 -outline-offset-4 outline-primary',
            )}
        >
            {isVisible ? (
                <PdfCanvas pdfDocument={pdfDocument} arrayBuffer={arrayBuffer} pageNumber={pageNumber} scale={0.3} />
            ) : (
                <div className="flex h-full w-full items-center justify-center text-[0.9375rem] text-[#4a5568]">
                    {pageNumber}
                </div>
            )}
            <span className="absolute inset-x-0 bottom-0 bg-[#0a1a2a] py-0.5 text-center text-sm font-medium text-white">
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
            <div className="panel flex min-h-[520px] items-center justify-center p-6 text-gray-700">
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
            <p className="text-pretty break-words text-gray-700">
                Preview of {pdfFile.name}, {pdfFile.pageCount} {pdfFile.pageCount === 1 ? 'page' : 'pages'}. Page{' '}
                {currentPage} is {Math.round(currentDims?.width || 0)} × {Math.round(currentDims?.height || 0)} pts and
                becomes {Math.round(targetDims.width)} × {Math.round(targetDims.height)} pts.
            </p>
            <div
                ref={containerRef}
                className="panel relative flex min-h-[520px] items-center justify-center overflow-hidden p-6"
            >
                <div
                    className="theme-fixed relative overflow-hidden bg-white shadow-lift"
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

            <div className="flex items-center justify-center gap-3">
                <button
                    type="button"
                    aria-label="Previous page"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="btn-secondary size-11 p-0"
                >
                    <CaretLeft weight="bold" className="size-4" aria-hidden="true" />
                </button>
                <span className="min-w-28 text-center text-ink tabular-nums">
                    Page {currentPage} / {pdfFile.pageCount}
                </span>
                <button
                    type="button"
                    aria-label="Next page"
                    onClick={() => setCurrentPage((p) => Math.min(pdfFile.pageCount, p + 1))}
                    disabled={currentPage === pdfFile.pageCount}
                    className="btn-secondary size-11 p-0"
                >
                    <CaretRight weight="bold" className="size-4" aria-hidden="true" />
                </button>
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
    const { items, add, start, reset, remove, retry, cancelOne, cancelAll, isBusy, idleCount, done } =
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

    const dropzone = useDropzone({
        onDrop: add,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: true,
        noClick: items.length > 0,
        noKeyboard: items.length > 0,
    });
    const { getRootProps, getInputProps } = dropzone;
    const adder = useDropzone({ onDrop: add, accept: { 'application/pdf': ['.pdf'] }, disabled: isBusy });

    const renderDone = ({ file, result }: BatchItem<Blob>) => {
        if (!result) return null;
        const name = buildNormalizedFilename(file.name);
        return (
            <>
                <span className="min-w-0 flex-1 text-[0.9375rem] text-ink">
                    {formatBytes(file.size)} became {formatBytes(result.size)}
                </span>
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
            <StartSheet
                dropzone={dropzone}
                title="Drop PDF files here"
                hint="Make every page A4, Letter or another size, with a preview before you download"
                action="Choose PDF files"
                onFiles={add}
                sample={{ label: 'Try a sample contract', files: ['contract'] }}
                scene={<NormalizeScene />}
            />
        );
    }

    const activeModeHint = SCALING_MODES.find((m) => m.id === mode)?.hint;

    return (
        <div className="space-y-6" {...getRootProps()}>
            <input {...getInputProps()} />
            <div className="grid gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="tool-stage min-w-0 space-y-6">
                    <PreviewPane key={items[0].id} file={items[0].file} targetDims={targetDims} mode={mode} />
                    <BatchList
                        items={items}
                        renderDone={renderDone}
                        onRemove={remove}
                        onRetry={retry}
                        onCancel={cancelOne}
                        onDownloadAll={handleDownloadAll}
                    />
                    <AddFiles dropzone={adder} label="Add more files" drive={{ onFiles: add }} disabled={isBusy} />
                </div>

                <div className="tool-side space-y-4">
                    <div className="space-y-2">
                        <label htmlFor="target-page-size" className="block text-xl font-semibold text-ink">
                            Page size
                        </label>
                        <select
                            id="target-page-size"
                            value={selectedSize}
                            onChange={(e) => changeSize(e.target.value)}
                            className="field w-full cursor-pointer"
                        >
                            {SIZE_PRESETS.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.label}
                                </option>
                            ))}
                        </select>
                        <Choices
                            legend="Orientation"
                            name="orientation"
                            value={orientation}
                            options={[
                                { value: 'portrait', label: 'Portrait' },
                                { value: 'landscape', label: 'Landscape' },
                            ]}
                            onChange={changeOrientation}
                        />
                    </div>

                    <section className="border-t border-dashed border-gray-300 pt-4">
                        <h2 className="text-xl font-semibold text-ink">Fitting the content</h2>
                        <Choices
                            legend="Content scaling"
                            name="scaling"
                            value={mode}
                            options={SCALING_MODES.map((m) => ({ value: m.id, label: m.label }))}
                            onChange={changeMode}
                        />
                        <p className="text-[0.9375rem] text-gray-600">{activeModeHint}</p>
                        <button type="button" className="link-action" onClick={resetSettings} disabled={isBusy}>
                            Reset settings
                        </button>
                    </section>

                    <div className="tool-action space-y-3 border-t border-dashed border-gray-300 pt-5">
                        {(idleCount > 0 || isBusy) && (
                            <button
                                type="button"
                                className="btn-primary min-h-12 w-full"
                                onClick={start}
                                disabled={isBusy}
                            >
                                {isBusy && (
                                    <SpinnerGap weight="bold" className="size-5 animate-spin" aria-hidden="true" />
                                )}
                                {isBusy
                                    ? 'Normalizing'
                                    : idleCount === 1
                                      ? 'Normalize 1 file'
                                      : `Normalize ${idleCount} files`}
                            </button>
                        )}
                        {isBusy && (
                            <button type="button" className="btn-secondary w-full" onClick={cancelAll}>
                                Cancel all
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
