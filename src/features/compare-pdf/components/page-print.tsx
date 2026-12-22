'use client';

import { useEffect, useRef } from 'react';
import { renderPdfPage } from '../lib/pdf-renderer';
import type { PdfInfo } from '../types';

/** The first page of a chosen file, as a print on the desk. */
export function PagePrint({ pdf }: { pdf: PdfInfo }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const controller = new AbortController();
        renderPdfPage(pdf, 1, 1, controller.signal).then(
            (page) => {
                const canvas = canvasRef.current;
                if (!page || !canvas) return;
                canvas.width = page.width;
                canvas.height = page.height;
                canvas.getContext('2d')?.putImageData(page.imageData, 0, 0);
            },
            () => undefined, // the blank sheet stays; comparing reports what is wrong with the file
        );
        return () => controller.abort();
    }, [pdf]);

    return (
        <canvas
            ref={canvasRef}
            role="img"
            aria-label={`First page of ${pdf.name}`}
            className="theme-fixed aspect-3/4 w-full bg-white object-contain shadow-lift"
        />
    );
}
