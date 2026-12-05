import Image from 'next/image';
import { BoxOverlay, PageStage, keepOnPage, type LoadedPdf, type PlacedBox } from '@/features/sign-pdf/placement';
import type { EditItem, TextItem } from '../types';
import { FONT_STACK, LINE_HEIGHT, MAX_SIZE, MIN_SIZE } from '../lib/text';

const MIN_BOX = { width: 8, height: 8 };

interface PdfViewerProps {
    pdf: LoadedPdf;
    pageIndex: number;
    order: number[];
    items: EditItem[];
    selectedId: string | null;
    onPageChange: (index: number) => void;
    onUpdate: (id: string, patch: Partial<EditItem>) => void;
    onUpdateText: (item: TextItem, patch: Partial<Pick<TextItem, 'size'>>) => void;
    onRemove: (id: string) => void;
    onSelect: (id: string | null) => void;
}

const LABELS = { text: 'Text', shape: 'Shape', image: 'Image' } as const;

export function PdfViewer({
    pdf,
    pageIndex,
    order,
    items,
    selectedId,
    onPageChange,
    onUpdate,
    onUpdateText,
    onRemove,
    onSelect,
}: PdfViewerProps) {
    const page = pdf.pages[pageIndex];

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
                {items
                    .filter((item) => item.pageIndex === pageIndex)
                    .map((item) => (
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
                                        fontFamily: FONT_STACK,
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
            </div>
        </PageStage>
    );
}
