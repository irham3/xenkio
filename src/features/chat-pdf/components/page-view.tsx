'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { renderPdfPage } from '@/lib/pdf-preview';

export function PageView({ document, page }: { document: PDFDocumentProxy; page: number }) {
    const holder = useRef<HTMLDivElement>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const abort = new AbortController();
        const box = holder.current;
        if (!box) return;
        setFailed(false);
        box.replaceChildren();
        renderPdfPage(document, page, { width: box.clientWidth || 600 }, abort.signal)
            .then((canvas) => {
                if (abort.signal.aborted) return;
                canvas.className = 'h-auto w-full';
                box.replaceChildren(canvas);
                box.scrollIntoView({ block: 'nearest' });
            })
            .catch(() => !abort.signal.aborted && setFailed(true));
        return () => abort.abort();
    }, [document, page]);

    return (
        <figure className="space-y-2">
            <figcaption className="text-sm text-gray-600">
                Page {page} of {document.numPages}
                {failed && ' could not be drawn.'}
            </figcaption>
            <div ref={holder} className="min-h-40 overflow-hidden rounded-xl border border-gray-200 bg-white" />
        </figure>
    );
}
