'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadSimple, Plus, DownloadSimple, ArrowCounterClockwise, SpinnerGap, FileText, Copy, CaretLeft, CaretRight, Check, CaretDown } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { saveAs } from 'file-saver';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { useCropPdf } from '../hooks/use-crop-pdf';
import { PdfFile, CropRect, PageDimensions, CropMode } from '../types';

// ============================================================================
// Paper size presets (dimensions in PDF points: 1 inch = 72 points)
// ============================================================================
interface CropPreset {
    id: string;
    label: string;
    /** Width in points (portrait). null = free crop */
    width: number | null;
    /** Height in points (portrait). null = free crop */
    height: number | null;
    group: 'paper' | 'ratio' | 'special';
}

const CROP_PRESETS: CropPreset[] = [
    { id: 'free', label: 'Free crop', width: null, height: null, group: 'special' },
    // ISO Paper sizes
    { id: 'a3', label: 'A3 (297×420 mm)', width: 841.89, height: 1190.55, group: 'paper' },
    { id: 'a4', label: 'A4 (210×297 mm)', width: 595.28, height: 841.89, group: 'paper' },
    { id: 'a5', label: 'A5 (148×210 mm)', width: 419.53, height: 595.28, group: 'paper' },
    { id: 'a6', label: 'A6 (105×148 mm)', width: 297.64, height: 419.53, group: 'paper' },
    // US Paper Sizes
    { id: 'letter', label: 'US Letter (8.5×11")', width: 612, height: 792, group: 'paper' },
    { id: 'legal', label: 'US Legal (8.5×14")', width: 612, height: 1008, group: 'paper' },
    // JIS
    { id: 'b5', label: 'B5 (176×250 mm)', width: 498.90, height: 708.66, group: 'paper' },
    // Common Ratios
    { id: 'square', label: 'Square (1:1)', width: 1, height: 1, group: 'ratio' },
    { id: '16-9', label: 'Widescreen (16:9)', width: 16, height: 9, group: 'ratio' },
    { id: '4-3', label: 'Standard (4:3)', width: 4, height: 3, group: 'ratio' },
    { id: '3-2', label: 'Photo (3:2)', width: 3, height: 2, group: 'ratio' },
];

// ============================================================================
// PDF Page Canvas (renders a PDF page onto a canvas)
// ============================================================================
interface PdfCanvasProps {
    pdfDocument: PDFDocumentProxy;
    pageNumber: number;
    scale: number;
}

// Mount with key={pageNumber} so loading and error state start fresh on every page.
function PdfCanvas({ pdfDocument, pageNumber, scale }: PdfCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        let isCancelled = false;
        let renderTask: RenderTask | null = null;

        const render = async () => {
            try {
                const page = await pdfDocument.getPage(pageNumber);
                const canvas = canvasRef.current;
                if (!canvas || isCancelled) return;

                const viewport = page.getViewport({ scale: scale * window.devicePixelRatio });
                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);

                renderTask = page.render({ canvas, viewport });
                await renderTask.promise;

                if (!isCancelled) setIsLoading(false);
            } catch (error) {
                if (isCancelled) return;
                console.error(`Failed to render PDF page ${pageNumber}:`, error);
                setIsLoading(false);
                setHasError(true);
            }
        };

        render();

        return () => {
            isCancelled = true;
            renderTask?.cancel();
        };
    }, [pdfDocument, pageNumber, scale]);

    if (hasError) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-xl">
                <FileText className="w-10 h-10 text-red-300"  weight="duotone"/>
            </div>
        );
    }

    return (
        <div className="relative w-full h-full">
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-xl z-10">
                    <SpinnerGap className="w-6 h-6 text-primary animate-spin" />
                </div>
            )}
            <canvas
                ref={canvasRef}
                className={cn(
                    'w-full h-full object-contain rounded-xl bg-white transition-opacity duration-300',
                    isLoading ? 'opacity-0' : 'opacity-100'
                )}
            />
        </div>
    );
}

// ============================================================================
// Crop Overlay - The interactive crop rectangle on top of the canvas
// ============================================================================
interface CropOverlayProps {
    containerWidth: number;
    containerHeight: number;
    pdfWidth: number;
    pdfHeight: number;
    cropRect: CropRect;
    onCropChange: (rect: CropRect) => void;
}

function CropOverlay({
    containerWidth,
    containerHeight,
    pdfWidth,
    pdfHeight,
    cropRect,
    onCropChange,
}: CropOverlayProps) {
    const [dragState, setDragState] = useState<{
        type: 'move' | 'resize';
        handlePos?: string;
        startX: number;
        startY: number;
        startRect: CropRect;
    } | null>(null);

    // Scale factors: PDF points to screen pixels
    const scaleX = containerWidth / pdfWidth;
    const scaleY = containerHeight / pdfHeight;

    // Convert crop rect from PDF points to screen pixels
    const screenX = cropRect.x * scaleX;
    const screenY = cropRect.y * scaleY;
    const screenW = cropRect.width * scaleX;
    const screenH = cropRect.height * scaleY;

    const handlePointerDown = useCallback(
        (e: React.PointerEvent, type: 'move' | 'resize', handlePos?: string) => {
            e.preventDefault();
            e.stopPropagation();
            setDragState({
                type,
                handlePos,
                startX: e.clientX,
                startY: e.clientY,
                startRect: { ...cropRect },
            });
        },
        [cropRect]
    );

    useEffect(() => {
        if (!dragState) return;

        const handlePointerMove = (e: PointerEvent) => {
            const dx = (e.clientX - dragState.startX) / scaleX;
            const dy = (e.clientY - dragState.startY) / scaleY;
            const sr = dragState.startRect;

            if (dragState.type === 'move') {
                const newX = Math.max(0, Math.min(pdfWidth - sr.width, sr.x + dx));
                const newY = Math.max(0, Math.min(pdfHeight - sr.height, sr.y + dy));
                onCropChange({ ...sr, x: newX, y: newY });
            } else if (dragState.type === 'resize' && dragState.handlePos) {
                let newX = sr.x;
                let newY = sr.y;
                let newW = sr.width;
                let newH = sr.height;

                const pos = dragState.handlePos;

                if (pos.includes('w')) {
                    newX = Math.max(0, Math.min(sr.x + sr.width - 20, sr.x + dx));
                    newW = sr.width - (newX - sr.x);
                }
                if (pos.includes('e')) {
                    newW = Math.max(20, Math.min(pdfWidth - sr.x, sr.width + dx));
                }
                if (pos.includes('n')) {
                    newY = Math.max(0, Math.min(sr.y + sr.height - 20, sr.y + dy));
                    newH = sr.height - (newY - sr.y);
                }
                if (pos.includes('s')) {
                    newH = Math.max(20, Math.min(pdfHeight - sr.y, sr.height + dy));
                }

                onCropChange({ x: newX, y: newY, width: newW, height: newH });
            }
        };

        const handlePointerUp = () => {
            setDragState(null);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);

        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointercancel', handlePointerUp);
        };
    }, [dragState, scaleX, scaleY, pdfWidth, pdfHeight, onCropChange]);

    // Arrow keys move the selection; with Shift they resize it.
    const handleKeyDown = (e: React.KeyboardEvent) => {
        const step = e.altKey ? 1 : 5;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (dx === 0 && dy === 0) return;
        e.preventDefault();
        const { x, y, width, height } = cropRect;
        onCropChange(e.shiftKey
            ? {
                x,
                y,
                width: Math.max(Math.min(20, width), Math.min(pdfWidth - x, width + dx)),
                height: Math.max(Math.min(20, height), Math.min(pdfHeight - y, height + dy)),
            }
            : {
                x: Math.max(0, Math.min(pdfWidth - width, x + dx)),
                y: Math.max(0, Math.min(pdfHeight - height, y + dy)),
                width,
                height,
            });
    };

    const handles = ['nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e'];

    const getHandleStyle = (pos: string): React.CSSProperties => {
        const size = 10;
        const offset = -size / 2;
        const style: React.CSSProperties = {
            position: 'absolute',
            width: size,
            height: size,
            backgroundColor: '#0278B8',
            border: '2px solid white',
            borderRadius: 2,
            zIndex: 30,
        };

        if (pos.includes('n')) style.top = offset;
        if (pos.includes('s')) style.bottom = offset;
        if (pos.includes('w')) style.left = offset;
        if (pos.includes('e')) style.right = offset;

        // Center handles on edges
        if (pos === 'n' || pos === 's') { style.left = '50%'; style.transform = 'translateX(-50%)'; }
        if (pos === 'w' || pos === 'e') { style.top = '50%'; style.transform = 'translateY(-50%)'; }

        // Cursors
        const cursors: Record<string, string> = {
            nw: 'nw-resize', ne: 'ne-resize', sw: 'sw-resize', se: 'se-resize',
            n: 'n-resize', s: 's-resize', w: 'w-resize', e: 'e-resize',
        };
        style.cursor = cursors[pos] || 'pointer';

        return style;
    };

    return (
        <div
            className="absolute inset-0 z-20"
            style={{ pointerEvents: 'none' }}
        >
            {/* Dimmed areas */}
            <div
                className="absolute bg-black/40"
                style={{ top: 0, left: 0, right: 0, height: screenY }}
            />
            <div
                className="absolute bg-black/40"
                style={{ top: screenY + screenH, left: 0, right: 0, bottom: 0 }}
            />
            <div
                className="absolute bg-black/40"
                style={{ top: screenY, left: 0, width: screenX, height: screenH }}
            />
            <div
                className="absolute bg-black/40"
                style={{
                    top: screenY,
                    left: screenX + screenW,
                    right: 0,
                    height: screenH,
                }}
            />

            {/* Crop selection */}
            <div
                className="absolute border-2 border-primary"
                style={{
                    left: screenX,
                    top: screenY,
                    width: screenW,
                    height: screenH,
                    cursor: 'move',
                    pointerEvents: 'auto',
                    touchAction: 'none',
                }}
                role="group"
                tabIndex={0}
                aria-label="Crop area. Arrow keys move it, Shift plus arrow keys resize it."
                onKeyDown={handleKeyDown}
                onPointerDown={(e) => handlePointerDown(e, 'move')}
            >
                {/* Dashed grid lines (rule of thirds) */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-1/3 left-0 right-0 border-t border-dashed border-primary-300/60" />
                    <div className="absolute top-2/3 left-0 right-0 border-t border-dashed border-primary-300/60" />
                    <div className="absolute left-1/3 top-0 bottom-0 border-l border-dashed border-primary-300/60" />
                    <div className="absolute left-2/3 top-0 bottom-0 border-l border-dashed border-primary-300/60" />
                </div>

                {/* Resize handles */}
                {handles.map((pos) => (
                    <div
                        key={pos}
                        style={{ ...getHandleStyle(pos), pointerEvents: 'auto', touchAction: 'none' }}
                        onPointerDown={(e) => handlePointerDown(e, 'resize', pos)}
                    />
                ))}
            </div>
        </div>
    );
}

// ============================================================================
// Page thumbnail strip
// ============================================================================
interface PageThumbnailProps {
    pageNumber: number;
    isActive: boolean;
    hasCrop: boolean;
    onClick: () => void;
    pdfDocument: PDFDocumentProxy;
}

function PageThumbnail({ pageNumber, isActive, hasCrop, onClick, pdfDocument }: PageThumbnailProps) {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    // Long documents only render the thumbnails that are scrolled into view.
    useEffect(() => {
        const button = buttonRef.current;
        if (!button) return;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                setIsVisible(true);
                observer.disconnect();
            }
        });
        observer.observe(button);
        return () => observer.disconnect();
    }, []);

    return (
        <button
            ref={buttonRef}
            type="button"
            onClick={onClick}
            aria-label={`Page ${pageNumber}`}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
                'relative shrink-0 w-16 h-20 rounded-xl overflow-hidden border-2 transition-colors duration-200',
                isActive
                    ? 'border-primary ring-2 ring-primary-200'
                    : 'border-gray-200 hover:border-primary-300'
            )}
        >
            {isVisible && <PdfCanvas pdfDocument={pdfDocument} pageNumber={pageNumber} scale={0.3} />}
            <div className="absolute bottom-0 inset-x-0 bg-black/60 px-1">
                <span className="text-xs text-white font-medium">{pageNumber}</span>
            </div>
            {hasCrop && (
                <div className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-primary rounded-full flex items-center justify-center">
                    <Check className="w-2 h-2 text-white"  weight="duotone"/>
                </div>
            )}
        </button>
    );
}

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
        [pdfFile]
    );
    const [cropRects, setCropRects] = useState<Map<number, CropRect>>(new Map());
    const [cropMode, setCropMode] = useState<CropMode>('all');
    const [selectedPreset, setSelectedPreset] = useState<string>('free');
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const containerRef = useRef<HTMLDivElement>(null);

    // Initialize crop rects when dimensions are ready  
    const initializeCropRects = useCallback((dims: PageDimensions[]) => {
        const newRects = new Map<number, CropRect>();
        dims.forEach((d, i) => {
            // Default crop: full page with 5% margin
            const marginX = d.width * 0.05;
            const marginY = d.height * 0.05;
            newRects.set(i, {
                x: marginX,
                y: marginY,
                width: d.width - marginX * 2,
                height: d.height - marginY * 2,
            });
        });
        setCropRects(newRects);
    }, []);

    useEffect(() => {
        isMountedRef.current = true;
        return () => { isMountedRef.current = false; };
    }, []);

    // Frees the pdf.js document when the file is replaced or the tool is closed.
    useEffect(() => {
        if (!pdfFile) return;
        return () => { void pdfFile.destroy(); };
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

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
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
            initializeCropRects(loaded.pageViews);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to load PDF');
        } finally {
            setIsLoadingFile(false);
        }
    }, [loadPdf, initializeCropRects]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        onDropRejected: () => toast.error('Please choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        disabled: isLoadingFile,
    });

    const handleCropChange = useCallback((rect: CropRect) => {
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
    }, [cropMode, currentPage, pageDimensions]);

    const handleApplyToAll = useCallback(() => {
        const currentRect = cropRects.get(currentPage - 1);
        const currentDims = pageDimensions[currentPage - 1];
        if (!currentRect || !currentDims) return;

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
            toast.success('Cropped PDF downloaded successfully!');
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
    const handlePresetChange = useCallback((presetId: string) => {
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
    }, [pageDimensions, cropMode, currentPage]);

    const handleResetCrop = useCallback(() => {
        if (pageDimensions.length > 0) {
            initializeCropRects(pageDimensions);
            toast.success('Crop reset to default');
        }
    }, [pageDimensions, initializeCropRects]);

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

    const currentCropRect = cropRects.get(currentPage - 1);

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
                        className={cn('dropzone cursor-pointer px-6 py-12', isDragActive && 'border-primary bg-primary-50')}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center justify-center text-center gap-4">
                            <UploadSimple className="size-10 text-primary" weight="duotone"/>
                            <div className="space-y-2">
                                <p className="text-lg font-semibold text-ink">
                                    {isLoadingFile ? 'Opening PDF...' : isDragActive ? 'Drop your PDF here' : 'Select PDF file'}
                                </p>
                                <p className="text-gray-600">
                                    or drag and drop PDF file here to crop
                                </p>
                            </div>
                            <Button size="lg" type="button" disabled={isLoadingFile}>
                                {isLoadingFile
                                    ? <SpinnerGap className="w-4 h-4 mr-2 animate-spin" />
                                    : <Plus className="w-4 h-4 mr-2"  weight="duotone"/>}
                                Select PDF file
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="mt-12 grid gap-8 border-t border-dashed border-gray-300 pt-10 md:grid-cols-3">
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Visual crop editor</h2>
                        <p className="text-sm leading-relaxed">Drag and resize the crop area directly on the PDF preview. Rule-of-thirds grid for precision.</p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Batch or per page</h2>
                        <p className="text-sm leading-relaxed">Apply the same crop to all pages at once, or customize the crop area for each page individually.</p>
                    </section>
                    <section className="space-y-2">
                        <h2 className="text-lg font-semibold tracking-tight text-ink">Private</h2>
                        <p className="text-sm leading-relaxed">Your files are processed locally in your browser and never uploaded to any server.</p>
                    </section>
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
                            className="min-h-11 rounded-full px-4 text-sm font-medium text-gray-700 transition-colors aria-pressed:bg-ink aria-pressed:text-white"
                            aria-pressed={cropMode === 'all'}
                            onClick={() => setCropMode('all')}
                        >
                            All pages
                        </button>
                        <button
                            type="button"
                            className="min-h-11 rounded-full px-4 text-sm font-medium text-gray-700 transition-colors aria-pressed:bg-ink aria-pressed:text-white"
                            aria-pressed={cropMode === 'individual'}
                            onClick={() => setCropMode('individual')}
                        >
                            Per page
                        </button>
                    </div>

                    {/* Paper size preset dropdown */}
                    <div className="relative">
                        <div className="flex items-center gap-1.5">
                            <label htmlFor="crop-preset-select" className="text-xs text-gray-600 hidden sm:inline">Format:</label>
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
                                            <option key={p.id} value={p.id}>{p.label}</option>
                                        ))}
                                    </optgroup>
                                    <optgroup label="Aspect ratios">
                                        {CROP_PRESETS.filter((p) => p.group === 'ratio').map((p) => (
                                            <option key={p.id} value={p.id}>{p.label}</option>
                                        ))}
                                    </optgroup>
                                </select>
                                <CaretDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none"  weight="duotone"/>
                            </div>
                        </div>
                    </div>

                    {cropMode === 'individual' && (
                        <Button
                            variant="outline"
                            onClick={handleApplyToAll}
                        >
                            <Copy className="w-3.5 h-3.5 mr-1"  weight="duotone"/>
                            Apply to all
                        </Button>
                    )}

                    <Button variant="outline" onClick={handleResetCrop}>
                        <ArrowCounterClockwise className="w-3.5 h-3.5 mr-1"  weight="duotone"/>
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
                    <Button
                        onClick={handleDownload}
                        disabled={isProcessing}
                    >
                        {isProcessing ? (
                            <>
                                <SpinnerGap className="w-4 h-4 mr-2 animate-spin" />
                                Processing...
                            </>
                        ) : (
                            <>
                                <DownloadSimple className="w-4 h-4 mr-2"  weight="duotone"/>
                                Download cropped PDF
                            </>
                        )}
                    </Button>
                </div>
            </div>

            <p className="text-xs text-gray-600">
                Cropping hides everything outside the box. The hidden content stays inside the file, so do not use it to redact sensitive text.
            </p>

            {/* Main editor area */}
            <div className="flex gap-4">
                {/* Page thumbnails (left sidebar) */}
                {pdfFile.pageCount > 1 && (
                    <div className="hidden md:flex flex-col gap-2 max-h-170 overflow-y-auto pr-1 scrollbar-themed">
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
                        className="relative flex items-center justify-center"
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
                        <div className="flex items-center justify-center gap-4 py-3 bg-white border-t border-gray-200">
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Previous page"
                                disabled={currentPage <= 1}
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            >
                                <CaretLeft className="w-4 h-4"  weight="duotone"/>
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
                                <CaretRight className="w-4 h-4"  weight="duotone"/>
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
