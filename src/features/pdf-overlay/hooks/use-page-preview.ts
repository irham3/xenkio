'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '@/lib/pdf-worker';
import { loadPdfDocument } from '@/features/merge-pdf/lib/pdf-utils';
import { describeStampError, stampPage, type PrepareStamper } from '../lib/stamp';

// iOS Safari refuses canvases above roughly 16.7 million pixels.
const MAX_CANVAS_PIXELS = 16_000_000;
const DEBOUNCE_MS = 150;

type Loaded = { file: File; doc: PDFDocument; error?: undefined } | { file: File; doc?: undefined; error: string };

/**
 * Renders one page of `file` with the marks drawn by the export code itself, so the preview
 * shows what the download holds. The page is copied into a one-page PDF once, then stamped
 * and drawn by pdf.js whenever the settings change.
 */
export function usePagePreview({
    file,
    cursor,
    pagesFor,
    prepare,
    canvasRef,
    width,
    offset,
}: {
    file: File | null;
    /** Position among the chosen pages. */
    cursor: number;
    pagesFor: (pageCount: number) => number[];
    prepare: PrepareStamper | null;
    canvasRef: React.RefObject<HTMLCanvasElement | null>;
    /** Displayed width in CSS pixels; 0 until measured. */
    width: number;
    /** Count carried over from the files before this one, such as Bates numbers. */
    offset: number;
}) {
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const [rendered, setRendered] = useState<{ key: string; error: string | null } | null>(null);
    const pageCopy = useRef<{ key: string; bytes: Promise<Uint8Array> } | null>(null);

    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        file.arrayBuffer()
            .then((bytes) => loadPdfDocument(bytes, { updateMetadata: false }))
            .then((doc) => {
                // pdf-lib opens some damaged files and only fails once the pages are read.
                if (doc.getPageCount() === 0) throw new Error('The PDF has no pages.');
                if (!cancelled) setLoaded({ file, doc });
            })
            .catch((error: unknown) => !cancelled && setLoaded({ file, error: describeStampError(error) }));
        return () => {
            cancelled = true;
        };
    }, [file]);

    const current = loaded && loaded.file === file ? loaded : null;
    const doc = current?.doc ?? null;
    const pageCount = doc?.getPageCount() ?? 0;
    const chosen = useMemo(() => (pageCount ? pagesFor(pageCount) : []), [pageCount, pagesFor]);
    const pages = chosen.length ? chosen : [0];
    const position = Math.min(Math.max(cursor, 0), pages.length - 1);
    const pageIndex = pages[position];
    const renderKey = file ? `${file.name}:${file.lastModified}:${file.size}:${pageIndex}` : '';

    useEffect(() => {
        if (!doc || !file || width === 0) return;
        let cancelled = false;
        let destroy: (() => Promise<void>) | undefined;

        if (pageCopy.current?.key !== renderKey) {
            const bytes = (async () => {
                const single = await PDFDocument.create();
                const [copy] = await single.copyPages(doc, [pageIndex]);
                single.addPage(copy);
                return single.save();
            })();
            pageCopy.current = { key: renderKey, bytes };
        }
        const copyBytes = pageCopy.current.bytes;

        const render = async () => {
            const single = await PDFDocument.load(await copyBytes);
            if (prepare) {
                const stamper = await prepare(single, file.name, offset);
                stampPage(single, single.getPage(0), stamper, pageIndex, pageCount);
            }
            const bytes = await single.save();
            if (cancelled) return;

            const pdfjs = await getPdfjs();
            const task = pdfjs.getDocument({ data: bytes });
            destroy = () => task.destroy();
            const page = await (await task.promise).getPage(1);
            const base = page.getViewport({ scale: 1 });
            const scale = Math.min(
                (width * window.devicePixelRatio) / base.width,
                Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)),
            );
            const viewport = page.getViewport({ scale });
            // Draw off screen so a slow render never shows half a page.
            const buffer = document.createElement('canvas');
            buffer.width = Math.ceil(viewport.width);
            buffer.height = Math.ceil(viewport.height);
            await page.render({ canvas: buffer, viewport }).promise;
            const canvas = canvasRef.current;
            if (cancelled || !canvas) return;
            canvas.width = buffer.width;
            canvas.height = buffer.height;
            canvas.getContext('2d')?.drawImage(buffer, 0, 0);
            buffer.width = 0;
            setRendered({ key: renderKey, error: null });
        };

        const timer = setTimeout(() => {
            render()
                .catch((error: unknown) => {
                    if (cancelled) return;
                    console.error(error);
                    setRendered({ key: renderKey, error: 'This page could not be previewed.' });
                })
                .finally(() => void destroy?.());
        }, DEBOUNCE_MS);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [doc, file, pageIndex, pageCount, renderKey, prepare, canvasRef, width, offset]);

    const shown = rendered?.key === renderKey ? rendered : null;
    return {
        pageCount,
        chosen,
        pages,
        position,
        pageIndex,
        ready: shown !== null && shown.error === null,
        loading: file !== null && current === null,
        error: current?.error ?? shown?.error ?? null,
    };
}
