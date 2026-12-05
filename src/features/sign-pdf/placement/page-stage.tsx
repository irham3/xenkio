import { useState, type ReactNode } from 'react';
import { CaretLeft, CaretRight, MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import type { LoadedPdf } from './pdf';
import type { PageInfo } from './geometry';
import { PageCanvas } from './page-canvas';

const ZOOM_STEP = 0.25;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;

/** One page with an overlay for placed boxes, plus page and zoom controls. */
export function PageStage({
    pdf,
    pageIndex,
    onPageChange,
    onDeselect,
    order,
    pageInfo,
    rotation,
    children,
}: {
    pdf: LoadedPdf;
    pageIndex: number;
    onPageChange: (index: number) => void;
    onDeselect: () => void;
    /** Source page indexes in display order, when pages were reordered or removed. */
    order?: number[];
    /** The page as displayed, when it differs from the file (turned pages). */
    pageInfo?: PageInfo;
    rotation?: number;
    children: ReactNode;
}) {
    const [zoom, setZoom] = useState(1);
    const page = pageInfo ?? pdf.pages[pageIndex];
    const total = order?.length ?? pdf.pages.length;
    const position = order ? order.indexOf(pageIndex) : pageIndex;
    const goTo = (target: number) => onPageChange(order ? order[target] : target);

    return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden panel bg-washi-deep">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white p-2">
                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Previous page"
                        onClick={() => goTo(position - 1)}
                        disabled={position === 0}
                    >
                        <CaretLeft className="h-4 w-4" weight="duotone" />
                    </Button>
                    <span className="font-mono text-sm text-gray-600" aria-live="polite">
                        Page {position + 1} of {total}
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Next page"
                        onClick={() => goTo(position + 1)}
                        disabled={position >= total - 1}
                    >
                        <CaretRight className="h-4 w-4" weight="duotone" />
                    </Button>
                </div>
                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Zoom out"
                        onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))}
                        disabled={zoom <= MIN_ZOOM}
                    >
                        <MagnifyingGlassMinus className="h-4 w-4" weight="duotone" />
                    </Button>
                    <span className="w-12 text-center font-mono text-xs text-gray-600">{Math.round(zoom * 100)}%</span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Zoom in"
                        onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))}
                        disabled={zoom >= MAX_ZOOM}
                    >
                        <MagnifyingGlassPlus className="h-4 w-4" weight="duotone" />
                    </Button>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto p-4 md:p-6">
                <div
                    className="relative mx-auto bg-white"
                    style={{
                        width: `${zoom * 100}%`,
                        maxWidth: page.width * 1.5 * zoom,
                        aspectRatio: `${page.width} / ${page.height}`,
                    }}
                >
                    <PageCanvas
                        key={pageIndex}
                        doc={pdf.doc}
                        pageIndex={pageIndex}
                        rotation={rotation}
                        className="absolute inset-0"
                    />
                    <div
                        className="absolute inset-0"
                        onPointerDown={(e) => {
                            if (e.target === e.currentTarget) onDeselect();
                        }}
                    >
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
