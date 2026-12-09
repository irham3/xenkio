'use client';

import { useEffect, useRef, useState } from 'react';
import { CaretLeft, CaretRight, MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePagePreview } from '../hooks/use-page-preview';
import type { PrepareStamper } from '../lib/stamp';
import { FIELD } from './controls';

interface PreviewFile {
    id: string;
    file: File;
}

/** The chosen pages of one file, drawn with the current settings, one page at a time. */
export function OverlayPreview({
    files,
    prepare,
    pagesFor,
    offsetFor,
}: {
    files: PreviewFile[];
    /** Count carried over from the files before this one, such as Bates numbers. */
    offsetFor: (id: string) => number;
    prepare: PrepareStamper | null;
    /** 0-based pages that get marks, for a file of `pageCount` pages. */
    pagesFor: (pageCount: number) => number[];
}) {
    const [fileId, setFileId] = useState<string | null>(null);
    const current = files.find((entry) => entry.id === fileId) ?? files[0] ?? null;
    const [cursor, setCursor] = useState(0);
    const [width, setWidth] = useState(0);
    // Zoomed, the page is twice the frame's width and scrolls, so small numbers can be read.
    const [zoomed, setZoomed] = useState(false);
    const frameRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return;
        const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width / 20) * 20));
        observer.observe(frame);
        return () => observer.disconnect();
    }, []);

    const preview = usePagePreview({
        file: current?.file ?? null,
        cursor,
        pagesFor,
        prepare,
        canvasRef,
        width: zoomed ? width * 2 : width,
        offset: current ? offsetFor(current.id) : 0,
    });
    const { pageCount, chosen, pages, position, pageIndex } = preview;

    const note =
        preview.error ??
        (pageCount > 0 && chosen.length === 0
            ? 'None of the pages you chose are in this file, so nothing is added to it.'
            : null);

    return (
        <section aria-labelledby="overlay-preview-title" className="panel space-y-4 p-4 sm:p-5 lg:sticky lg:top-24">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="overlay-preview-title" className="text-lg font-semibold text-ink">
                    Preview
                </h2>
                {files.length > 1 && (
                    <label className="flex min-w-0 flex-1 basis-56 items-center gap-2 text-sm text-gray-700 sm:flex-none">
                        <span className="sr-only">File to preview</span>
                        <select
                            value={current?.id ?? ''}
                            onChange={(event) => {
                                setFileId(event.target.value);
                                setCursor(0);
                            }}
                            className={cn(FIELD, 'min-w-0 truncate')}
                        >
                            {files.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                    {entry.file.name}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-pressed={zoomed}
                    aria-label="Zoom in"
                    title={zoomed ? 'Show the whole page' : 'Zoom in'}
                    onClick={() => setZoomed((value) => !value)}
                    className="ml-auto"
                >
                    {zoomed ? (
                        <MagnifyingGlassMinus className="size-4" weight="bold" aria-hidden />
                    ) : (
                        <MagnifyingGlassPlus className="size-4" weight="bold" aria-hidden />
                    )}
                </Button>
            </div>

            <div
                ref={frameRef}
                className={cn(
                    'relative min-h-64 rounded-lg bg-washi-deep p-3 sm:p-6',
                    zoomed
                        ? 'max-h-[55vh] overflow-auto lg:max-h-[calc(100vh-16rem)]'
                        : 'flex items-center justify-center',
                )}
            >
                <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={
                        pageCount ? `Page ${pageIndex + 1} of ${pageCount} with your settings applied` : 'Page preview'
                    }
                    className={cn(
                        'block h-auto bg-white shadow-lift',
                        zoomed ? 'w-[200%] max-w-none' : 'max-h-[55vh] w-auto max-w-full lg:max-h-[calc(100vh-16rem)]',
                        !preview.ready && 'opacity-60',
                        // The canvas still holds the file shown before, which is not the one that failed.
                        preview.error && 'invisible',
                    )}
                />
                {preview.loading && (
                    <p
                        className={cn('absolute text-sm text-gray-600', zoomed && 'inset-x-0 top-6 text-center')}
                        role="status"
                    >
                        Reading the PDF…
                    </p>
                )}
            </div>

            {note && (
                <p className="text-sm text-gray-700" role="status">
                    {note}
                </p>
            )}

            {pageCount > 0 && (
                <div className="flex items-center justify-between gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Previous page"
                        disabled={position === 0}
                        onClick={() => setCursor(position - 1)}
                    >
                        <CaretLeft className="size-4" weight="bold" aria-hidden />
                    </Button>
                    <p className="text-sm text-gray-700" aria-live="polite">
                        Page <span className="font-mono tabular-nums">{pageIndex + 1}</span> of{' '}
                        <span className="font-mono tabular-nums">{pageCount}</span>
                        {chosen.length > 0 && chosen.length < pageCount && (
                            <span className="text-gray-600">
                                {' '}
                                (<span className="font-mono tabular-nums">{chosen.length}</span> chosen)
                            </span>
                        )}
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Next page"
                        disabled={position >= pages.length - 1}
                        onClick={() => setCursor(position + 1)}
                    >
                        <CaretRight className="size-4" weight="bold" aria-hidden />
                    </Button>
                </div>
            )}
        </section>
    );
}
