'use client';

import { useState, useRef, useEffect } from 'react';
import { SpinnerGap, FileText } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

type LayerConfig = Awaited<ReturnType<PDFDocumentProxy['getOptionalContentConfig']>>;

// ============================================================================
// PDF Page Canvas (renders a PDF page onto a canvas)
// ============================================================================
interface PdfCanvasProps {
    pdfDocument: PDFDocumentProxy;
    pageNumber: number;
    scale: number;
    /** Which optional layers to draw; the file's own settings when left out. */
    layers?: LayerConfig;
}

// Mount with key={pageNumber} so loading and error state start fresh on every page.
export function PdfCanvas({ pdfDocument, pageNumber, scale, layers }: PdfCanvasProps) {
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

                renderTask = page.render({
                    canvas,
                    viewport,
                    optionalContentConfigPromise: layers && Promise.resolve(layers),
                });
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
    }, [pdfDocument, pageNumber, scale, layers]);

    if (hasError) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-error-50 rounded-xl">
                <FileText className="w-10 h-10 text-error-600" weight="bold" />
            </div>
        );
    }

    return (
        <div className="relative w-full h-full">
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-xl z-10">
                    <SpinnerGap weight="bold" className="w-6 h-6 text-brand animate-spin" />
                </div>
            )}
            <canvas
                ref={canvasRef}
                className={cn(
                    'w-full h-full object-contain rounded-xl bg-surface transition-opacity duration-300',
                    isLoading ? 'opacity-0' : 'opacity-100',
                )}
            />
        </div>
    );
}
