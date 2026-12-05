'use client';

import { useState, useEffect, useRef } from 'react';
import { FileText } from '@phosphor-icons/react/dist/ssr';
import { getPdfjs } from '@/lib/pdf-worker';

const THUMBNAIL_WIDTH = 200;

interface PdfThumbnailProps {
    file: File;
    onLoad: (url: string) => void;
    rotation: number;
}

async function renderFirstPage(file: File, rotation: number, signal: AbortSignal): Promise<string> {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
    try {
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        signal.throwIfAborted();
        // The viewport rotation replaces the page's own, so add the two.
        const angle = (page.rotate + rotation) % 360;
        const { width } = page.getViewport({ scale: 1, rotation: angle });
        const viewport = page.getViewport({ scale: THUMBNAIL_WIDTH / width, rotation: angle });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, viewport }).promise;
        const url = canvas.toDataURL('image/jpeg', 0.8);
        canvas.width = 0;
        canvas.height = 0;
        return url;
    } finally {
        await loadingTask.destroy();
    }
}

export function PdfThumbnail({ file, onLoad, rotation }: PdfThumbnailProps) {
    const [hasError, setHasError] = useState(false);
    const onLoadRef = useRef(onLoad);

    useEffect(() => {
        onLoadRef.current = onLoad;
    }, [onLoad]);

    useEffect(() => {
        const controller = new AbortController();

        renderFirstPage(file, rotation, controller.signal).then(
            (url) => {
                if (!controller.signal.aborted) onLoadRef.current(url);
            },
            (error: unknown) => {
                if (controller.signal.aborted) return;
                console.error('Failed to render PDF thumbnail:', error);
                setHasError(true);
            },
        );

        return () => controller.abort();
    }, [file, rotation]);

    if (!hasError) return null;

    return (
        <div className="absolute inset-0 flex items-center justify-center bg-error-50">
            <FileText className="w-10 h-10 text-red-300" weight="duotone" aria-label="Preview unavailable" />
        </div>
    );
}
