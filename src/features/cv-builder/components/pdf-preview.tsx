'use client';

import { useEffect, useRef } from 'react';
import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';

/** The pages of the exported file, drawn as they are. */
export function PdfPreview({ bytes }: { bytes: Uint8Array }) {
    const holder = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let stale = false;
        void (async () => {
            const { getDocument } = await getPdfjs();
            const task = getDocument({ data: bytes.slice() });
            try {
                const document = await task.promise;
                const pages: HTMLCanvasElement[] = [];
                for (let number = 1; number <= document.numPages && !stale; number++) {
                    const page = await getPdfPage(document, number);
                    const viewport = page.getViewport({ scale: 2 });
                    const canvas = window.document.createElement('canvas');
                    canvas.width = viewport.width;
                    canvas.height = viewport.height;
                    canvas.className = 'block w-full bg-white shadow-[0_10px_28px_var(--color-shade)]';
                    canvas.setAttribute('aria-label', `Page ${number} of the CV`);
                    await page.render({ canvas, viewport }).promise;
                    pages.push(canvas);
                }
                // The old pages stay until the new ones are ready, so typing does not make it flash.
                if (!stale) holder.current?.replaceChildren(...pages);
            } finally {
                await task.destroy();
            }
        })().catch(() => undefined);
        return () => {
            stale = true;
        };
    }, [bytes]);

    return <div ref={holder} className="space-y-3" />;
}
