'use client';

import { useState, useEffect, useRef } from 'react';
import { FileText, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { getPdfPage } from '@/lib/pdf-worker';
import { cn } from '@/lib/utils';
import { Turned } from '@/components/tools/turned';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';

const GRID_WIDTH = 240;
const ZOOM_WIDTH = 900;

interface PdfPageThumbnailProps {
    pdfDocument?: PDFDocumentProxy;
    pageNumber: number;
    rotation: number;
}

export function PdfPageThumbnail({ pdfDocument, pageNumber, rotation }: PdfPageThumbnailProps) {
    if (!pdfDocument) return <PreviewUnavailable />;

    return (
        <HoverCard openDelay={300} closeDelay={0}>
            <HoverCardTrigger asChild>
                <div className="w-full h-full">
                    <Turned rotation={rotation}>
                        <PdfCanvas pdfDocument={pdfDocument} pageNumber={pageNumber} width={GRID_WIDTH} />
                    </Turned>
                </div>
            </HoverCardTrigger>
            <HoverCardContent
                side="right"
                align="center"
                className="w-[min(600px,90vw)] p-2 bg-surface rounded-xl shadow-lift border-gray-200 z-50"
            >
                <div className="w-full aspect-3/4 bg-gray-50 rounded-xl overflow-hidden relative">
                    <Turned rotation={rotation}>
                        <PdfCanvas pdfDocument={pdfDocument} pageNumber={pageNumber} width={ZOOM_WIDTH} />
                    </Turned>
                    <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/70 text-white text-xs rounded">
                        Page {pageNumber}
                    </div>
                </div>
            </HoverCardContent>
        </HoverCard>
    );
}

function PreviewUnavailable() {
    return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-xl">
            <FileText className="w-10 h-10 text-gray-300" weight="bold" aria-label="Preview unavailable" />
        </div>
    );
}

interface PdfCanvasProps {
    pdfDocument: PDFDocumentProxy;
    pageNumber: number;
    width: number;
}

function PdfCanvas({ pdfDocument, pageNumber, width }: PdfCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    // Long documents would otherwise rasterise every page at once.
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setIsVisible(true);
                observer.disconnect();
            },
            { rootMargin: '200px' },
        );
        observer.observe(canvas);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!isVisible || !canvas) return;
        let isCancelled = false;
        let renderTask: RenderTask | undefined;

        const render = async () => {
            const page = await getPdfPage(pdfDocument, pageNumber);
            if (isCancelled) return;
            const base = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: width / base.width });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            renderTask = page.render({ canvas, viewport });
            await renderTask.promise;
            if (!isCancelled) setIsLoading(false);
        };

        render().catch((error: unknown) => {
            if (isCancelled) return;
            console.error(`Failed to render PDF page ${pageNumber}:`, error);
            setHasError(true);
        });

        return () => {
            isCancelled = true;
            renderTask?.cancel();
        };
    }, [isVisible, pdfDocument, pageNumber, width]);

    if (hasError) return <PreviewUnavailable />;

    return (
        <div className="relative w-full h-full">
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-xl z-10">
                    <SpinnerGap weight="bold" className="w-6 h-6 text-brand animate-spin" />
                </div>
            )}
            <canvas
                ref={canvasRef}
                role="img"
                aria-label={`Page ${pageNumber}`}
                className={cn(
                    'theme-fixed h-full w-full bg-white object-contain transition-opacity duration-300',
                    isLoading ? 'opacity-0' : 'opacity-100',
                )}
            />
        </div>
    );
}
