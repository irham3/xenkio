'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
    ArrowClockwise,
    ArrowCounterClockwise,
    CaretLeft,
    CaretRight,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    Plus,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { PdfCanvas } from '@/features/crop-pdf/components/pdf-canvas';
import type { RedactPdfApi } from '../hooks/use-redact-pdf';
import type { BoxColor } from '../types';
import { BoxLayer } from './box-layer';

const ZOOMS = [1, 1.5, 2, 3];

const segment =
    'min-h-11 rounded-full px-4 text-sm font-medium text-gray-700 transition-colors aria-pressed:bg-solid aria-pressed:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

const tool =
    'grid size-11 place-items-center rounded-full text-gray-700 transition-colors hover:bg-washi-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40';

export function PageView({
    api,
    color,
    onAnnounce,
}: {
    api: RedactPdfApi;
    color: BoxColor;
    onAnnounce: (message: string) => void;
}) {
    const { doc, pageIndex } = api;
    const frameRef = useRef<HTMLDivElement>(null);
    const [frameWidth, setFrameWidth] = useState(0);
    const [drawing, setDrawing] = useState(true);
    const [zoom, setZoom] = useState(0);
    const [viewHeight, setViewHeight] = useState(900);
    const helpId = useId();

    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return;
        const observer = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
        observer.observe(frame);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const measure = () => setViewHeight(window.innerHeight);
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, []);

    if (!doc) return null;
    const page = doc.pages[pageIndex];
    // Leaves room for the toolbar and help line, so the sticky page fits on screen.
    const maxHeight = Math.max(420, viewHeight - 260);
    const fit = frameWidth > 0 ? Math.min(frameWidth / page.width, maxHeight / page.height) : 0;
    const scale = fit * ZOOMS[zoom];
    const count = doc.pages.length;

    const go = (index: number) => {
        api.setPageIndex(Math.min(count - 1, Math.max(0, index)));
        api.setSelectedId(null);
    };

    const addCentred = () => {
        const width = Math.min(160, page.width / 2);
        const height = Math.min(24, page.height / 4);
        api.addBox(pageIndex, { x: (page.width - width) / 2, y: (page.height - height) / 2, width, height });
        onAnnounce(`Box added in the middle of page ${pageIndex + 1}. Move it with the arrow keys.`);
    };

    return (
        <section className="panel overflow-hidden" aria-label={`Page ${pageIndex + 1} of ${count}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-2 py-1 sm:px-3">
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        className={tool}
                        aria-label="Previous page"
                        disabled={pageIndex === 0}
                        onClick={() => go(pageIndex - 1)}
                    >
                        <CaretLeft className="size-5" weight="bold" aria-hidden="true" />
                    </button>
                    <label className="flex items-center gap-1.5 whitespace-nowrap text-sm text-gray-700">
                        <span className="sr-only">Go to page</span>
                        <select
                            value={pageIndex}
                            onChange={(event) => go(Number(event.target.value))}
                            className="field min-h-11 py-1 font-mono text-sm"
                        >
                            {doc.pages.map((_, index) => (
                                <option key={index} value={index}>
                                    {index + 1}
                                </option>
                            ))}
                        </select>
                        <span className="font-mono">/ {count}</span>
                    </label>
                    <button
                        type="button"
                        className={tool}
                        aria-label="Next page"
                        disabled={pageIndex >= count - 1}
                        onClick={() => go(pageIndex + 1)}
                    >
                        <CaretRight className="size-5" weight="bold" aria-hidden="true" />
                    </button>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        className={tool}
                        aria-label="Zoom out"
                        disabled={zoom === 0}
                        onClick={() => setZoom((z) => z - 1)}
                    >
                        <MagnifyingGlassMinus className="size-5" weight="bold" aria-hidden="true" />
                    </button>
                    <span className="w-12 text-center font-mono text-sm text-gray-700" aria-live="polite">
                        {Math.round(ZOOMS[zoom] * 100)}%
                    </span>
                    <button
                        type="button"
                        className={tool}
                        aria-label="Zoom in"
                        disabled={zoom === ZOOMS.length - 1}
                        onClick={() => setZoom((z) => z + 1)}
                    >
                        <MagnifyingGlassPlus className="size-5" weight="bold" aria-hidden="true" />
                    </button>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                    {/* Touch either draws or scrolls; a mouse can do both, so only touch screens get the switch. */}
                    <div
                        role="group"
                        aria-label="What touching the page does"
                        className="hidden items-center gap-1 rounded-full bg-washi-deep p-1 pointer-coarse:flex"
                    >
                        <button
                            type="button"
                            className={segment}
                            aria-pressed={drawing}
                            onClick={() => setDrawing(true)}
                        >
                            Draw
                        </button>
                        <button
                            type="button"
                            className={segment}
                            aria-pressed={!drawing}
                            onClick={() => setDrawing(false)}
                        >
                            Scroll
                        </button>
                    </div>
                    <Button variant="outline" size="sm" className="min-h-11" onClick={addCentred}>
                        <Plus className="mr-1 size-4" weight="bold" aria-hidden="true" />
                        Add box
                    </Button>
                    {/* One group, so Redo never wraps away from Undo on a narrow screen. */}
                    <div className="flex gap-1">
                        <button
                            type="button"
                            className={tool}
                            aria-label="Undo"
                            title="Undo (Ctrl+Z)"
                            disabled={!api.canUndo}
                            onClick={api.undo}
                        >
                            <ArrowCounterClockwise className="size-5" weight="bold" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            className={tool}
                            aria-label="Redo"
                            title="Redo (Ctrl+Shift+Z)"
                            disabled={!api.canRedo}
                            onClick={api.redo}
                        >
                            <ArrowClockwise className="size-5" weight="bold" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>

            <div
                ref={frameRef}
                className="overflow-auto overscroll-contain bg-washi-deep p-3 sm:p-4"
                style={zoom > 0 ? { maxHeight: maxHeight + 32 } : undefined}
            >
                {scale > 0 && (
                    <div
                        className="relative mx-auto shadow-lift"
                        style={{ width: page.width * scale, height: page.height * scale }}
                    >
                        <PdfCanvas
                            key={pageIndex}
                            pdfDocument={doc.pdf}
                            pageNumber={pageIndex + 1}
                            scale={scale}
                            layers={doc.layers}
                        />
                        <BoxLayer
                            page={page}
                            scale={scale}
                            boxes={api.boxes.filter((box) => box.page === pageIndex)}
                            candidates={api.candidates.filter((box) => box.page === pageIndex)}
                            selectedId={api.selectedId}
                            color={color}
                            drawing={drawing}
                            helpId={helpId}
                            onSelect={api.setSelectedId}
                            onCreate={(rect) => {
                                api.addBox(pageIndex, rect);
                                onAnnounce('Box added.');
                            }}
                            onChange={api.updateBox}
                            onDelete={(id) => {
                                api.removeBox(id);
                                onAnnounce('Box removed.');
                            }}
                            onAccept={(id) => api.accept([id])}
                            onReject={(id) => api.reject([id])}
                        />
                    </div>
                )}
            </div>

            <p id={helpId} className="border-t border-gray-200 px-4 py-3 text-xs text-gray-600">
                <span className="pointer-coarse:hidden">
                    Drag on the page to draw a box, or use Add box. A selected box moves with the arrow keys (Shift for
                    bigger steps), resizes with Alt and the arrow keys, and goes with Delete. Ctrl+Z undoes.
                </span>
                <span className="hidden pointer-coarse:inline">
                    Drag a finger on the page to draw a box. Zoom in for small text, and switch to Scroll to move around
                    the page. Drag a box&apos;s corners to resize it.
                </span>
            </p>
        </section>
    );
}
