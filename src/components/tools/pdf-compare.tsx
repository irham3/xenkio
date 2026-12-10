'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CompareView } from '@/components/tools/compare-view';
import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';

interface Page {
    before: string;
    after: string;
    width: number;
    height: number;
    count: number;
}

/** Screen pixels per PDF point: sharp enough to judge a recompressed picture. */
const SCALE = 2;

async function renderPage(blob: Blob, number: number) {
    const { getDocument } = await getPdfjs();
    const task = getDocument({ data: await blob.arrayBuffer() });
    try {
        const document = await task.promise;
        const page = await getPdfPage(document, Math.min(number, document.numPages));
        const viewport = page.getViewport({ scale: SCALE });
        const canvas = window.document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvas, viewport }).promise;
        const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!image) throw new Error('The page could not be drawn');
        return { image, width: canvas.width, height: canvas.height, count: document.numPages };
    } finally {
        await task.destroy();
    }
}

/**
 * One page of a PDF before and after. 'slider' lays one over the other, for output with the same page size;
 * 'side' puts them next to each other, for output whose pages changed shape.
 */
export function PdfCompare({ before, after, layout }: { before: Blob; after: Blob; layout: 'slider' | 'side' }) {
    const [number, setNumber] = useState(1);
    const [zoom, setZoom] = useState<'fit' | 'actual'>('fit');
    const [page, setPage] = useState<(Page & { number: number }) | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const urls: string[] = [];
        void (async () => {
            try {
                // One after the other: pdf.js shares its page count between open documents
                const first = await renderPage(before, number);
                const second = await renderPage(after, number);
                if (cancelled) return;
                urls.push(URL.createObjectURL(first.image), URL.createObjectURL(second.image));
                setPage({
                    number,
                    before: urls[0],
                    after: urls[1],
                    width: second.width,
                    height: second.height,
                    count: second.count,
                });
            } catch {
                if (!cancelled) setFailed(true);
            }
        })();
        return () => {
            cancelled = true;
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [before, after, number]);

    if (failed)
        return <p className="text-sm text-red-700">This PDF could not be previewed. The file itself is fine.</p>;
    if (!page) return <p className="py-10 text-center text-sm text-gray-600">Drawing the page...</p>;

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" disabled={number <= 1} onClick={() => setNumber(number - 1)}>
                        Previous
                    </Button>
                    <span className="text-sm tabular-nums text-gray-600" aria-live="polite">
                        Page {page.number} of {page.count}
                    </span>
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={number >= page.count}
                        onClick={() => setNumber(number + 1)}
                    >
                        Next
                    </Button>
                </div>
                {layout === 'slider' && (
                    <Button size="sm" variant="outline" onClick={() => setZoom(zoom === 'fit' ? 'actual' : 'fit')}>
                        {zoom === 'fit' ? 'Zoom in' : 'Fit to screen'}
                    </Button>
                )}
            </div>
            {layout === 'slider' ? (
                <CompareView
                    before={page.before}
                    after={page.after}
                    width={page.width}
                    height={page.height}
                    zoom={zoom}
                    beforeAlt={`Page ${page.number} of the original`}
                    afterAlt={`Page ${page.number} of the result`}
                />
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {(['before', 'after'] as const).map((side) => (
                        <figure key={side} className="min-w-0 space-y-1.5">
                            <figcaption className="text-sm font-medium text-ink">
                                {side === 'before' ? 'Before' : 'After'}
                            </figcaption>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={page[side]}
                                alt={`Page ${page.number}, ${side}`}
                                className="max-h-[65vh] w-full rounded-lg bg-washi-deep object-contain"
                            />
                        </figure>
                    ))}
                </div>
            )}
        </div>
    );
}
