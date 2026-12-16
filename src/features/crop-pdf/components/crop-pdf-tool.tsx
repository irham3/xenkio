'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useDropzone } from '@/lib/file-drop';
import {
    UploadSimple,
    Plus,
    DownloadSimple,
    ArrowCounterClockwise,
    SpinnerGap,
    Copy,
    CaretLeft,
    CaretRight,
    CaretDown,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DriveLinkImport } from '@/components/shared';
import { toast } from 'sonner';
import { saveAs } from 'file-saver';
import { useCropPdf } from '../hooks/use-crop-pdf';
import { PdfFile, CropRect, PageDimensions, CropMode } from '../types';
import { CROP_PRESETS } from '../constants';
import { PageThumbnail } from './page-thumbnail';
import { PdfCanvas } from './pdf-canvas';
import { CropOverlay } from './crop-overlay';

// ============================================================================
// Main Crop PDF Tool Component
// ============================================================================
export default function CropPdfTool() {
    const { loadPdf, cropPdf, isProcessing } = useCropPdf();
    const [pdfFile, setPdfFile] = useState<PdfFile | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoadingFile, setIsLoadingFile] = useState(false);
    const isMountedRef = useRef(true);
    const pageDimensions: PageDimensions[] = useMemo(
        () => pdfFile?.pageViews.map(({ width, height }) => ({ width, height })) ?? [],
        [pdfFile],
    );
    const [cropRects, setCropRects] = useState<Map<number, CropRect>>(new Map());
    const [cropMode, setCropMode] = useState<CropMode>('all');
    const [selectedPreset, setSelectedPreset] = useState<string>('free');
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    // Frees the pdf.js document when the file is replaced or the tool is closed.
    useEffect(() => {
        if (!pdfFile) return;
        return () => {
            void pdfFile.destroy();
        };
    }, [pdfFile]);

    // Observe container size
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

            setIsLoadingFile(true);
            try {
                const loaded = await loadPdf(file);
                if (!isMountedRef.current) {
                    await loaded.destroy();
                    return;
                }
                setPdfFile(loaded);
                setCurrentPage(1);
            } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Failed to load PDF');
            } finally {
                setIsLoadingFile(false);
            }
        },
        [loadPdf],
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        onDropRejected: () => toast.error('Please choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        disabled: isLoadingFile,
    });

    const handleCropChange = useCallback(
        (rect: CropRect) => {
            setCropRects((prev) => {
                const next = new Map(prev);
                if (cropMode === 'all') {
                    // Apply proportionally to all pages
                    const currentDims = pageDimensions[currentPage - 1];
                    if (!currentDims) return next;

                    for (let i = 0; i < pageDimensions.length; i++) {
                        const dims = pageDimensions[i];
                        const ratioX = dims.width / currentDims.width;
                        const ratioY = dims.height / currentDims.height;
                        next.set(i, {
                            x: rect.x * ratioX,
                            y: rect.y * ratioY,
                            width: rect.width * ratioX,
                            height: rect.height * ratioY,
                        });
                    }
                } else {
                    next.set(currentPage - 1, rect);
                }
                return next;
            });
        },
        [cropMode, currentPage, pageDimensions],
    );

    const handleApplyToAll = useCallback(() => {
        const currentRect = cropRects.get(currentPage - 1);
        const currentDims = pageDimensions[currentPage - 1];
        if (!currentDims) return;
        // The current page is uncropped, so every page becomes uncropped.
        if (!currentRect) {
            setCropRects(new Map());
            toast.success('Crop applied to all pages');
            return;
        }

        setCropRects((prev) => {
            const next = new Map(prev);
            for (let i = 0; i < pageDimensions.length; i++) {
                const dims = pageDimensions[i];
                const ratioX = dims.width / currentDims.width;
                const ratioY = dims.height / currentDims.height;
                next.set(i, {
                    x: currentRect.x * ratioX,
                    y: currentRect.y * ratioY,
                    width: currentRect.width * ratioX,
                    height: currentRect.height * ratioY,
                });
            }
            return next;
        });

        toast.success('Crop applied to all pages');
    }, [cropRects, currentPage, pageDimensions]);

    const handleDownload = useCallback(async () => {
        if (!pdfFile) return;

        try {
            const blob = await cropPdf(pdfFile, cropRects);
            saveAs(blob, `${pdfFile.name.replace(/\.pdf$/i, '')}-cropped.pdf`);
            toast.success('Cropped PDF downloaded');
        } catch (error) {
            console.error('Crop failed:', error);
            toast.error('Failed to crop PDF. Please try again.');
        }
    }, [pdfFile, cropRects, cropPdf]);

    const handleReset = useCallback(() => {
        setPdfFile(null);
        setCurrentPage(1);
        setCropRects(new Map());
        setCropMode('all');
        setSelectedPreset('free');
    }, []);

    // Apply a preset to all pages (or current page in individual mode)
    const handlePresetChange = useCallback(
        (presetId: string) => {
            setSelectedPreset(presetId);
            const preset = CROP_PRESETS.find((p) => p.id === presetId);
            if (!preset || !preset.width || !preset.height) {
                // Free crop: only the selection changes.
                return;
            }
            const { width, height } = preset;

            setCropRects((prev) => {
                const next = new Map(prev);
                const isRatio = preset.group === 'ratio';

                const applyToPage = (pageIdx: number) => {
                    const dims = pageDimensions[pageIdx];
                    if (!dims) return;

                    let cropW: number;
                    let cropH: number;

                    if (isRatio) {
                        // Fit the aspect ratio as large as possible within the page
                        const aspect = width / height;
                        if (dims.width / dims.height > aspect) {
                            cropH = dims.height * 0.9;
                            cropW = cropH * aspect;
                        } else {
                            cropW = dims.width * 0.9;
                            cropH = cropW / aspect;
                        }
                    } else {
                        // Paper size: exact points in the page's orientation, clamped to the page
                        const isLandscape = dims.width > dims.height;
                        cropW = Math.min(isLandscape ? height : width, dims.width);
                        cropH = Math.min(isLandscape ? width : height, dims.height);
                    }

                    // Center the crop rect on the page
                    const cropX = Math.max(0, (dims.width - cropW) / 2);
                    const cropY = Math.max(0, (dims.height - cropH) / 2);

                    next.set(pageIdx, { x: cropX, y: cropY, width: cropW, height: cropH });
                };

                if (cropMode === 'all') {
                    for (let i = 0; i < pageDimensions.length; i++) {
                        applyToPage(i);
                    }
                } else {
                    applyToPage(currentPage - 1);
                }

                return next;
            });

            toast.success(`Preset applied: ${preset.label}`);
        },
        [pageDimensions, cropMode, currentPage],
    );

    const handleResetCrop = useCallback(() => {
        setCropRects(new Map());
        toast.success('Crop reset to the full page');
    }, []);

    // Calculate render scale based on container size
    const currentDims = pageDimensions[currentPage - 1];
    let renderScale = 1;
    if (currentDims && containerSize.width > 0 && containerSize.height > 0) {
        const scaleW = containerSize.width / currentDims.width;
        const scaleH = containerSize.height / currentDims.height;
        renderScale = Math.min(scaleW, scaleH);
    }

    const renderedWidth = currentDims ? currentDims.width * renderScale : 0;
    const renderedHeight = currentDims ? currentDims.height * renderScale : 0;

    // Pages without an entry are uncropped: the box covers the page and download leaves them alone.
    const currentCropRect: CropRect | undefined =
        cropRects.get(currentPage - 1) ?? (currentDims && { x: 0, y: 0, ...currentDims });

    // Current crop dimensions for display
    const cropInfo = currentCropRect
        ? {
              width: Math.round(currentCropRect.width),
              height: Math.round(currentCropRect.height),
          }
        : null;

    // ========================================================================
    // Upload state
    // ========================================================================
    if (!pdfFile) {
        return (
            <div>
                <div className="w-full">
                    <div
                        {...getRootProps()}
                        className={cn(
                            'dropzone cursor-pointer px-6 py-12',
                            isDragActive && 'border-primary bg-primary-50',
                        )}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center justify-center text-center gap-4">
                            <UploadSimple className="size-10 text-brand" weight="bold" />
                            <p className="text-lg font-semibold text-ink">
                                {isLoadingFile
                                    ? 'Opening PDF...'
                                    : isDragActive
                                      ? 'Drop your PDF here'
                                      : 'Select PDF file'}
                            </p>
                            <Button size="lg" type="button" disabled={isLoadingFile}>
                                {isLoadingFile ? (
                                    <SpinnerGap weight="bold" className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Plus className="w-4 h-4 mr-2" weight="bold" />
                                )}
                                Select PDF file
                            </Button>
                        </div>
                    </div>
                    <DriveLinkImport onFile={(file) => void onDrop([file])} disabled={isLoadingFile} />
                </div>
            </div>
        );
    }

    // ========================================================================
    // Crop editor state
    // ========================================================================
    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="panel flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3 flex-wrap">
                    {/* Crop Mode Toggle */}
                    <div className="flex items-center gap-1 rounded-full bg-washi-deep p-1">
                        <button
                            type="button"
                            className="min-h-11 rounded-full px-4 text-sm font-medium text-gray-700 transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                            aria-pressed={cropMode === 'all'}
                            onClick={() => setCropMode('all')}
                        >
                            All pages
                        </button>
                        <button
                            type="button"
                            className="min-h-11 rounded-full px-4 text-sm font-medium text-gray-700 transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                            aria-pressed={cropMode === 'individual'}
                            onClick={() => setCropMode('individual')}
                        >
                            Per page
                        </button>
                    </div>

                    {/* Paper size preset dropdown */}
                    <div className="relative">
                        <div className="flex items-center gap-1.5">
                            <label htmlFor="crop-preset-select" className="text-xs text-gray-600 hidden sm:inline">
                                Format:
                            </label>
                            <div className="relative">
                                <select
                                    id="crop-preset-select"
                                    aria-label="Crop format"
                                    value={selectedPreset}
                                    onChange={(e) => handlePresetChange(e.target.value)}
                                    className="field cursor-pointer appearance-none pr-8 text-sm"
                                >
                                    <option value="free">Free crop</option>
                                    <optgroup label="Paper sizes">
                                        {CROP_PRESETS.filter((p) => p.group === 'paper').map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.label}
                                            </option>
                                        ))}
                                    </optgroup>
                                    <optgroup label="Aspect ratios">
                                        {CROP_PRESETS.filter((p) => p.group === 'ratio').map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.label}
                                            </option>
                                        ))}
                                    </optgroup>
                                </select>
                                <CaretDown
                                    className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none"
                                    weight="bold"
                                />
                            </div>
                        </div>
                    </div>

                    {cropMode === 'individual' && (
                        <Button variant="outline" onClick={handleApplyToAll}>
                            <Copy className="w-3.5 h-3.5 mr-1" weight="bold" />
                            Apply to all
                        </Button>
                    )}

                    <Button variant="outline" onClick={handleResetCrop}>
                        <ArrowCounterClockwise className="w-3.5 h-3.5 mr-1" weight="bold" />
                        Reset crop
                    </Button>

                    {cropInfo && (
                        <span className="hidden font-mono text-xs text-gray-600 sm:inline">
                            {cropInfo.width} × {cropInfo.height} pt
                        </span>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="ghost" onClick={handleReset}>
                        Change file
                    </Button>
                    <Button onClick={handleDownload} disabled={isProcessing || cropRects.size === 0}>
                        {isProcessing ? (
                            <>
                                <SpinnerGap weight="bold" className="w-4 h-4 mr-2 animate-spin" />
                                Processing...
                            </>
                        ) : (
                            <>
                                <DownloadSimple className="w-4 h-4 mr-2" weight="bold" />
                                Download cropped PDF
                            </>
                        )}
                    </Button>
                </div>
            </div>

            <p className="text-xs text-gray-600">
                Cropping hides everything outside the box. The hidden content stays inside the file, so do not use it to
                redact sensitive text.
            </p>

            {/* Main editor area */}
            <div className="flex gap-4">
                {/* Page thumbnails (left sidebar) */}
                {pdfFile.pageCount > 1 && (
                    <div className="hidden md:flex flex-col gap-2 max-h-[calc(100vh-7rem)] self-start sticky top-24 overflow-y-auto pr-1 scrollbar-themed">
                        {Array.from({ length: pdfFile.pageCount }, (_, i) => (
                            <PageThumbnail
                                key={i}
                                pageNumber={i + 1}
                                isActive={currentPage === i + 1}
                                hasCrop={cropRects.has(i)}
                                onClick={() => setCurrentPage(i + 1)}
                                pdfDocument={pdfFile.pdfDocument}
                            />
                        ))}
                    </div>
                )}

                {/* Canvas + Crop overlay */}
                <div className="panel min-w-0 flex-1 overflow-hidden bg-washi-deep">
                    <div
                        ref={containerRef}
                        className="relative flex items-center justify-center p-2"
                        style={{ height: 600 }}
                    >
                        {currentDims && containerSize.width > 0 && (
                            <div
                                className="relative"
                                style={{
                                    width: renderedWidth,
                                    height: renderedHeight,
                                }}
                            >
                                <PdfCanvas
                                    key={currentPage}
                                    pdfDocument={pdfFile.pdfDocument}
                                    pageNumber={currentPage}
                                    scale={renderScale}
                                />

                                {currentCropRect && (
                                    <CropOverlay
                                        containerWidth={renderedWidth}
                                        containerHeight={renderedHeight}
                                        pdfWidth={currentDims.width}
                                        pdfHeight={currentDims.height}
                                        cropRect={currentCropRect}
                                        onCropChange={handleCropChange}
                                    />
                                )}
                            </div>
                        )}
                    </div>

                    {/* Navigation bar for pages */}
                    {pdfFile.pageCount > 1 && (
                        <div className="flex items-center justify-center gap-4 py-3 bg-surface border-t border-gray-200">
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Previous page"
                                disabled={currentPage <= 1}
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            >
                                <CaretLeft className="w-4 h-4" weight="bold" />
                            </Button>
                            <span className="font-mono text-sm text-gray-600">
                                Page {currentPage} of {pdfFile.pageCount}
                            </span>
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Next page"
                                disabled={currentPage >= pdfFile.pageCount}
                                onClick={() => setCurrentPage((p) => Math.min(pdfFile.pageCount, p + 1))}
                            >
                                <CaretRight className="w-4 h-4" weight="bold" />
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
