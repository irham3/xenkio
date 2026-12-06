'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { DEFAULT_ZOOM } from '../lib/pdf-renderer';

const PAGE_PADDING = 48;
/** Keeps high zoom on dense screens within what browsers accept for a canvas. */
const MAX_CANVAS_PIXELS = 16_000_000;

interface PdfViewerProps {
    pdfDoc: PDFDocumentProxy;
    currentPage: number;
    zoom: number;
    isFullscreen?: boolean;
}

export function PdfViewer({ pdfDoc, currentPage, zoom, isFullscreen }: PdfViewerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [hasFailed, setHasFailed] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        let cancelled = false;
        let task: RenderTask | undefined;

        async function render(target: HTMLCanvasElement, available: number): Promise<void> {
            const page = await pdfDoc.getPage(currentPage);
            if (cancelled) return;

            // At the default zoom, wide pages shrink to fit narrow screens.
            const naturalWidth = page.getViewport({ scale: 1 }).width * DEFAULT_ZOOM;
            const fit = Math.min(1, available / naturalWidth);
            const viewport = page.getViewport({ scale: zoom * fit });
            const ratio = Math.min(
                window.devicePixelRatio || 1,
                Math.sqrt(MAX_CANVAS_PIXELS / (viewport.width * viewport.height)),
            );

            target.width = Math.floor(viewport.width * ratio);
            target.height = Math.floor(viewport.height * ratio);
            target.style.width = `${Math.floor(viewport.width)}px`;
            target.style.height = `${Math.floor(viewport.height)}px`;

            task = page.render({ canvas: target, viewport, transform: [ratio, 0, 0, ratio, 0, 0] });
            await task.promise;
            if (!cancelled) setHasFailed(false);
        }

        render(canvas, container.clientWidth - PAGE_PADDING).catch((err: unknown) => {
            if (cancelled) return;
            console.error('Page rendering failed:', err);
            setHasFailed(true);
        });

        return () => {
            cancelled = true;
            task?.cancel();
        };
    }, [pdfDoc, currentPage, zoom, isFullscreen]);

    return (
        <div
            ref={containerRef}
            className="h-full overflow-auto bg-washi-deep"
            style={{
                height: isFullscreen ? '100%' : 'calc(100vh - 280px)',
                minHeight: isFullscreen ? 'auto' : '500px',
            }}
        >
            {hasFailed && (
                <p role="alert" className="p-4 text-center text-sm text-red-700">
                    This page could not be displayed.
                </p>
            )}
            <div className="p-6 w-fit mx-auto">
                <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={`Page ${currentPage}`}
                    className="rounded-sm theme-fixed bg-white shadow-medium"
                    style={{ display: 'block' }}
                />
            </div>
        </div>
    );
}
