import Image from 'next/image';
import {
    BoxOverlay,
    PageStage,
    keepOnPage,
    type LoadedPdf,
    type PageInfo,
    type PlacedBox,
} from '@/features/sign-pdf/placement';
import type { EditItem, TextItem, TextRun } from '../types';
import { runArea } from '../lib/runs';
import { DrawLayer } from './draw-layer';
import { FONT_STACKS, LINE_HEIGHT, MAX_SIZE, MIN_SIZE } from '../lib/text';

const MIN_BOX = { width: 8, height: 8 };

interface PdfViewerProps {
    pdf: LoadedPdf;
    pageIndex: number;
    /** The page as displayed, with any turn applied. */
    page: PageInfo;
    /** Extra clockwise degrees on this page. */
    rotation: number;
    order: number[];
    items: EditItem[];
    selectedId: string | null;
    /** Lines already on this page; shown as buttons while text mode is on. */
    runs?: TextRun[];
    textMode: boolean;
    /** Present while the pen is on. */
    pen?: { color: string; width: number; onStroke: (stroke: [number, number][]) => void };
    onEditRun: (run: TextRun) => void;
    onPageChange: (index: number) => void;
    onUpdate: (id: string, patch: Partial<EditItem>) => void;
    onUpdateText: (item: TextItem, patch: Partial<Pick<TextItem, 'size'>>) => void;
    onRemove: (id: string) => void;
    onSelect: (id: string | null) => void;
}

const areaStyle = (page: PageInfo, a: { x: number; y: number; width: number; height: number }) => ({
    left: `${(a.x / page.width) * 100}%`,
    top: `${(a.y / page.height) * 100}%`,
    width: `${(a.width / page.width) * 100}%`,
    height: `${(a.height / page.height) * 100}%`,
});

const LABELS = { text: 'Text', shape: 'Shape', image: 'Image', ink: 'Drawing' } as const;

export function PdfViewer({
    pdf,
    pageIndex,
    page,
    rotation,
    order,
    items,
    selectedId,
    runs,
    textMode,
    pen,
    onEditRun,
    onPageChange,
    onUpdate,
    onUpdateText,
    onRemove,
    onSelect,
}: PdfViewerProps) {
    const onPage = items.filter((item) => item.pageIndex === pageIndex);

    /** Dragging moves a box; resizing a text box changes its font size instead of stretching it. */
    const change = (item: EditItem, box: PlacedBox) => {
        const resized = box.width !== item.box.width || box.height !== item.box.height;
        if (item.kind !== 'text' || !resized) return onUpdate(item.id, { box: keepOnPage(page, box) });
        const lines = item.text.split('\n').length;
        onUpdateText(item, { size: Math.min(MAX_SIZE, Math.max(MIN_SIZE, box.height / (lines * LINE_HEIGHT))) });
    };

    return (
        <PageStage
            pdf={pdf}
            pageIndex={pageIndex}
            order={order}
            pageInfo={page}
            rotation={rotation}
            onPageChange={onPageChange}
            onDeselect={() => onSelect(null)}
        >
            {/* Containing block for cqw units: text scales with the page at any zoom. */}
            <div
                className="absolute inset-0 [container-type:inline-size]"
                onPointerDown={(e) => {
                    if (e.target === e.currentTarget) onSelect(null);
                }}
            >
                {onPage.map((item) =>
                    item.kind === 'text' && item.cover ? (
                        <div
                            key={`cover-${item.id}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute"
                            style={{
                                left: `${(item.cover.x / page.width) * 100}%`,
                                top: `${(item.cover.y / page.height) * 100}%`,
                                width: `${(item.cover.width / page.width) * 100}%`,
                                height: `${(item.cover.height / page.height) * 100}%`,
                                backgroundColor: item.cover.fill,
                            }}
                        />
                    ) : null,
                )}
                {textMode &&
                    runs
                        ?.filter((run) => !items.some((item) => item.kind === 'text' && item.source === run.id))
                        .map((run) => (
                            <button
                                key={run.id}
                                type="button"
                                aria-label={`Edit text: ${run.text}`}
                                className="absolute cursor-text rounded-sm outline-1 outline-primary/40 hover:bg-primary/10 hover:outline focus-visible:outline-2"
                                style={{
                                    ...areaStyle(page, runArea(run)),
                                }}
                                onClick={() => onEditRun(run)}
                            />
                        ))}
                {onPage.map((item) => (
                    <BoxOverlay
                        key={item.id}
                        page={page}
                        box={item.box}
                        label={LABELS[item.kind]}
                        selected={selectedId === item.id}
                        minSize={MIN_BOX}
                        keepAspect={item.kind !== 'shape'}
                        onChange={(box) => change(item, box)}
                        onSelect={() => onSelect(item.id)}
                        onDeselect={() => onSelect(null)}
                        onRemove={() => onRemove(item.id)}
                    >
                        {item.kind === 'text' && (
                            <div
                                className="pointer-events-none h-full w-full whitespace-pre"
                                style={{
                                    color: item.color,
                                    fontFamily: FONT_STACKS[item.family],
                                    fontWeight: item.bold ? 700 : 400,
                                    fontStyle: item.italic ? 'italic' : 'normal',
                                    fontSize: `${(item.size / page.width) * 100}cqw`,
                                    lineHeight: LINE_HEIGHT,
                                }}
                            >
                                {item.text}
                            </div>
                        )}
                        {item.kind === 'shape' && (
                            <div
                                className="pointer-events-none h-full w-full"
                                style={{
                                    backgroundColor: item.fill,
                                    mixBlendMode: item.multiply ? 'multiply' : undefined,
                                }}
                            />
                        )}
                        {item.kind === 'ink' && (
                            <svg
                                viewBox={`0 0 ${item.w0} ${item.h0}`}
                                preserveAspectRatio="none"
                                aria-hidden="true"
                                className="pointer-events-none h-full w-full overflow-visible"
                            >
                                <polyline
                                    points={item.points.map((p) => p.join(',')).join(' ')}
                                    fill="none"
                                    stroke={item.color}
                                    strokeWidth={item.width}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        )}
                        {item.kind === 'image' && (
                            <Image
                                src={item.dataUrl}
                                alt=""
                                width={item.imageWidth}
                                height={item.imageHeight}
                                unoptimized
                                draggable={false}
                                className="pointer-events-none h-full w-full"
                            />
                        )}
                    </BoxOverlay>
                ))}
                {pen && <DrawLayer page={page} {...pen} />}
            </div>
        </PageStage>
    );
}
