'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
    UploadSimple, 
    Plus, 
    DownloadSimple, 
    ArrowCounterClockwise, 
    SpinnerGap, 
    FileText, 
    ArrowsOut, 
    Check, 
    CaretDown,
    Layout
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useNormalizePdf } from '../hooks/use-normalize-pdf';
import { PdfFile, PageDimensions, NormalizeMode, NormalizeOptions } from '../types';
import { getPdfjs } from '@/lib/pdf-worker';

// ============================================================================
// Paper size presets (dimensions in PDF points: 1 inch = 72 points)
// ============================================================================
interface SizePreset {
    id: string;
    label: string;
    width: number;
    height: number;
}

const SIZE_PRESETS: SizePreset[] = [
    { id: 'a4', label: 'A4 (210×297 mm)', width: 595.28, height: 841.89 },
    { id: 'a3', label: 'A3 (297×420 mm)', width: 841.89, height: 1190.55 },
    { id: 'a5', label: 'A5 (148×210 mm)', width: 419.53, height: 595.28 },
    { id: 'letter', label: 'US Letter (8.5×11")', width: 612, height: 792 },
    { id: 'legal', label: 'US Legal (8.5×14")', width: 612, height: 1008 },
    { id: 'f4', label: 'F4 / Folio (215×330 mm)', width: 609.45, height: 935.43 },
];

// ============================================================================
// PDF Page Canvas (renders a PDF page onto a canvas)
// ============================================================================
interface PdfCanvasProps {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDocument?: any;
    arrayBuffer: ArrayBuffer;
    pageNumber: number;
    scale: number;
    onDimensionsReady?: (width: number, height: number) => void;
}

function PdfCanvas({ pdfDocument, arrayBuffer, pageNumber, scale, onDimensionsReady }: PdfCanvasProps) {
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

                const viewport = page.getViewport({ scale });
                canvas.width = viewport.width;
                canvas.height = viewport.height;

                if (onDimensionsReady) {
                    const originalViewport = page.getViewport({ scale: 1 });
                    onDimensionsReady(originalViewport.width, originalViewport.height);
                }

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
    }, [pdfDocument, arrayBuffer, pageNumber, scale, onDimensionsReady]);

    if (hasError) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-lg">
                <FileText className="w-10 h-10 text-red-300" weight="duotone" />
            </div>
        );
    }

    return (
        <div className="relative w-full h-full">
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg z-10">
                    <SpinnerGap className="w-6 h-6 text-primary-500 animate-spin" />
                </div>
            )}
            <canvas
                ref={canvasRef}
                className={cn(
                    'w-full h-full object-contain rounded-lg bg-white transition-opacity duration-300',
                    isLoading ? 'opacity-0' : 'opacity-100'
                )}
            />
        </div>
    );
}

// ============================================================================
// Main Normalize PDF Tool Component
// ============================================================================
export default function NormalizePdfTool() {
    const { loadPdf, getPageDimensions, normalizePdf, isProcessing } = useNormalizePdf();
    const [pdfFile, setPdfFile] = useState<PdfFile | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageDimensions, setPageDimensions] = useState<PageDimensions[]>([]);
    const [selectedSize, setSelectedSize] = useState<string>('a4');
    const [mode, setMode] = useState<NormalizeMode>('fit');
    const containerRef = useRef<HTMLDivElement>(null);
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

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

        if (file.type !== 'application/pdf') {
            toast.error('Please upload a valid PDF file');
            return;
        }

        try {
            const loaded = await loadPdf(file);
            setPdfFile(loaded);
            setCurrentPage(1);

            const dims = await getPageDimensions(loaded);
            setPageDimensions(dims);
        } catch (err) {
            console.error(err);
            toast.error('Failed to load PDF');
        }
    }, [loadPdf, getPageDimensions]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    const handleDownload = useCallback(async () => {
        if (!pdfFile) return;

        const preset = SIZE_PRESETS.find(p => p.id === selectedSize) || SIZE_PRESETS[0];
        const options: NormalizeOptions = {
            targetSize: { width: preset.width, height: preset.height },
            mode,
            maintainAspectRatio: true
        };

        try {
            const blob = await normalizePdf(pdfFile, options);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${pdfFile.name.replace('.pdf', '')}-normalized.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success('Normalized PDF downloaded successfully!');
        } catch (error) {
            console.error('Normalization failed:', error);
            toast.error('Failed to normalize PDF. Please try again.');
        }
    }, [pdfFile, selectedSize, mode, normalizePdf]);

    const handleReset = useCallback(() => {
        setPdfFile(null);
        setCurrentPage(1);
        setPageDimensions([]);
        setSelectedSize('a4');
        setMode('fit');
    }, []);

    // Calculate render scale based on container size
    const currentDims = pageDimensions[currentPage - 1];
    let renderScale = 1;
    if (currentDims && containerSize.width > 0 && containerSize.height > 0) {
        const scaleW = containerSize.width / currentDims.width;
        const scaleH = containerSize.height / currentDims.height;
        renderScale = Math.min(scaleW, scaleH);
    }

    if (!pdfFile) {
        return (
            <div className="py-12">
                <div className="w-full max-w-4xl mx-auto">
                    <div
                        {...getRootProps()}
                        className={cn(
                            'relative border-2 border-dashed rounded-2xl p-16 transition-all duration-300 cursor-pointer',
                            isDragActive
                                ? 'border-primary-500 bg-primary-50'
                                : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
                        )}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center justify-center text-center space-y-6">
                            <div
                                className={cn(
                                    'w-20 h-20 rounded-2xl flex items-center justify-center transition-all',
                                    isDragActive ? 'bg-primary-100' : 'bg-gray-100'
                                )}
                            >
                                <UploadSimple
                                    className={cn(
                                        'w-10 h-10 transition-colors',
                                        isDragActive ? 'text-primary-600' : 'text-gray-400'
                                    )}
                                    weight="duotone" />
                            </div>
                            <div className="space-y-2">
                                <p className="text-xl font-semibold text-gray-900">
                                    {isDragActive ? 'Drop your PDF here' : 'Select PDF file'}
                                </p>
                                <p className="text-gray-500">
                                    or drag and drop PDF file here to normalize page sizes
                                </p>
                            </div>
                            <Button size="lg" className="mt-4" type="button">
                                <Plus className="w-4 h-4 mr-2" weight="duotone" />
                                Select PDF file
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto px-4 text-center">
                    <div className="space-y-3 p-6 bg-white rounded-xl shadow-sm border border-gray-100">
                        <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto text-primary-600 mb-4">
                            <ArrowsOut className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">Uniform Page Size</h3>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Convert all pages to a standard size like A4, Letter, or F4. Ideal for inconsistent scans.
                        </p>
                    </div>
                    <div className="space-y-3 p-6 bg-white rounded-xl shadow-sm border border-gray-100">
                        <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto text-primary-600 mb-4">
                            <Layout className="w-6 h-6" weight="duotone" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">Smart Scaling</h3>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Automatically fit, fill, or center original content within the new page dimensions.
                        </p>
                    </div>
                    <div className="space-y-3 p-6 bg-white rounded-xl shadow-sm border border-gray-100">
                        <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto text-primary-600 mb-4">
                            <FileText className="w-6 h-6" weight="duotone" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">Batch Processing</h3>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            Apply settings to all pages at once for a professional, consistent document layout.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 py-4">
            {/* Sidebar Controls */}
            <div className="lg:col-span-1 space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-soft space-y-6">
                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Output Settings</h3>
                        
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Target Page Size</label>
                            <div className="relative">
                                <select
                                    value={selectedSize}
                                    onChange={(e) => setSelectedSize(e.target.value)}
                                    className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:border-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition-all cursor-pointer"
                                >
                                    {SIZE_PRESETS.map((p) => (
                                        <option key={p.id} value={p.id}>{p.label}</option>
                                    ))}
                                </select>
                                <CaretDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" weight="duotone" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Content Scaling</label>
                            <div className="grid grid-cols-2 gap-2">
                                {(['fit', 'fill', 'center', 'stretch'] as NormalizeMode[]).map((m) => (
                                    <button
                                        key={m}
                                        type="button"
                                        onClick={() => setMode(m)}
                                        className={cn(
                                            'px-3 py-2 text-xs font-medium rounded-lg border transition-all capitalize',
                                            mode === m
                                                ? 'bg-primary-50 border-primary-500 text-primary-700 shadow-xs'
                                                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                                        )}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>
                            <p className="text-[10px] text-gray-500 mt-1">
                                {mode === 'fit' && 'Scales content to fit inside the page while keeping aspect ratio.'}
                                {mode === 'fill' && 'Scales content to cover the entire page (may crop edges).'}
                                {mode === 'center' && 'Centers original size content without scaling.'}
                                {mode === 'stretch' && 'Stretches content to fill the exact page dimensions.'}
                            </p>
                        </div>
                    </div>

                    <div className="pt-6 border-t border-gray-100 flex flex-col gap-3">
                        <Button 
                            className="w-full shadow-lg shadow-primary-500/20" 
                            size="lg"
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
                                    <DownloadSimple className="w-4 h-4 mr-2" weight="bold" />
                                    Normalize & Download
                                </>
                            )}
                        </Button>
                        <Button 
                            variant="outline" 
                            className="w-full" 
                            onClick={handleReset}
                            disabled={isProcessing}
                        >
                            <ArrowCounterClockwise className="w-4 h-4 mr-2" />
                            Reset
                        </Button>
                    </div>
                </div>

                {/* Info Card */}
                <div className="bg-primary-50 p-6 rounded-2xl border border-primary-100 space-y-3">
                    <h4 className="text-sm font-bold text-primary-900 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        File Information
                    </h4>
                    <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                            <span className="text-primary-700">Filename:</span>
                            <span className="text-primary-900 font-medium truncate ml-4">{pdfFile.name}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                            <span className="text-primary-700">Total Pages:</span>
                            <span className="text-primary-900 font-medium">{pdfFile.pageCount}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                            <span className="text-primary-700">Current Size:</span>
                            <span className="text-primary-900 font-medium">
                                {Math.round(currentDims?.width || 0)} × {Math.round(currentDims?.height || 0)} pts
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Preview Area */}
            <div className="lg:col-span-3 space-y-4">
                <div 
                    ref={containerRef}
                    className="relative bg-gray-100 rounded-3xl border border-gray-200 overflow-hidden min-h-[600px] flex items-center justify-center p-8"
                >
                    <div 
                        className="bg-white shadow-2xl transition-all duration-300 relative"
                        style={{
                            width: currentDims ? currentDims.width * renderScale : 0,
                            height: currentDims ? currentDims.height * renderScale : 0,
                        }}
                    >
                        <PdfCanvas
                            pdfDocument={pdfFile.pdfDocument}
                            arrayBuffer={pdfFile.arrayBuffer}
                            pageNumber={currentPage}
                            scale={renderScale * 2} // Render higher quality for preview
                        />
                        
                        {/* Page Indicator */}
                        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-white/80 backdrop-blur-md px-4 py-2 rounded-full border border-white/50 shadow-sm">
                            <button
                                type="button"
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-1 hover:bg-gray-100 rounded-full disabled:opacity-30 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                            </button>
                            <span className="text-sm font-semibold text-gray-700 min-w-[60px] text-center">
                                Page {currentPage} of {pdfFile.pageCount}
                            </span>
                            <button
                                type="button"
                                onClick={() => setCurrentPage(p => Math.min(pdfFile.pageCount, p + 1))}
                                disabled={currentPage === pdfFile.pageCount}
                                className="p-1 hover:bg-gray-100 rounded-full disabled:opacity-30 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Thumbnails strip */}
                <div className="flex gap-3 overflow-x-auto pb-4 px-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                    {Array.from({ length: pdfFile.pageCount }).map((_, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => setCurrentPage(i + 1)}
                            className={cn(
                                'relative shrink-0 w-20 h-28 rounded-xl overflow-hidden border-2 transition-all duration-200',
                                currentPage === i + 1
                                    ? 'border-primary-500 shadow-lg shadow-primary-500/20 ring-2 ring-primary-100'
                                    : 'border-white hover:border-primary-200'
                            )}
                        >
                            <PdfCanvas
                                pdfDocument={pdfFile.pdfDocument}
                                arrayBuffer={pdfFile.arrayBuffer}
                                pageNumber={i + 1}
                                scale={0.3}
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-black/40 p-1 text-center">
                                <span className="text-[10px] text-white font-bold">{i + 1}</span>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
