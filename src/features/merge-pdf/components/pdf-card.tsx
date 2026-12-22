'use client';

import { SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { PdfPreviewCard } from '@/components/tools/file-preview';
import { PdfFile } from '../types';
import { PdfThumbnail } from './pdf-thumbnail';
import { useSortable } from '@dnd-kit/sortable';
import Image from 'next/image';
import { formatSize } from '../lib/pdf-utils';

// Define types for dnd-kit attributes/listeners safely
type SortableAttributes = ReturnType<typeof useSortable>['attributes'];
type SortableListeners = ReturnType<typeof useSortable>['listeners'];

interface PdfCardProps {
    pdf: PdfFile;
    index: number;
    onRotate?: (id: string) => void;
    onRemove?: (id: string) => void;
    updateThumbnail: (id: string, rotation: number, url: string) => void;
    setNodeRef?: (node: HTMLElement | null) => void;
    style?: React.CSSProperties;
    attributes?: SortableAttributes;
    listeners?: SortableListeners;
    isOverlay?: boolean;
    dragWidth?: number;
}

export function PdfCard({
    pdf,
    index,
    onRotate,
    onRemove,
    updateThumbnail,
    setNodeRef,
    style,
    attributes,
    listeners,
    isOverlay = false,
    dragWidth,
}: PdfCardProps) {
    const { rotation } = pdf;

    return (
        <div
            ref={setNodeRef}
            style={{
                ...style,
                width: isOverlay && dragWidth ? dragWidth : style?.width,
            }}
            {...attributes}
            {...listeners}
            className={cn(
                'relative flex flex-col items-center gap-1 text-center',
                isOverlay ? 'z-50 w-60 cursor-grabbing' : 'w-full cursor-move min-[26rem]:w-[calc(50%-10px)] md:w-56',
            )}
        >
            {/* The first page as a print on the desk */}
            <div
                className={cn(
                    'theme-fixed relative aspect-3/4 w-full overflow-hidden bg-white shadow-lift',
                    index % 2 ? 'rotate-1' : '-rotate-1',
                )}
            >
                {pdf.thumbnailUrl ? (
                    <Image
                        src={pdf.thumbnailUrl}
                        alt={`Preview of ${pdf.name}`}
                        fill
                        unoptimized
                        className="pointer-events-none object-contain"
                    />
                ) : (
                    <>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <SpinnerGap weight="bold" className="size-6 animate-spin text-gray-500" />
                        </div>
                        <PdfThumbnail
                            file={pdf.file}
                            onLoad={(url) => updateThumbnail(pdf.id, rotation, url)}
                            rotation={rotation}
                        />
                    </>
                )}
                {!isOverlay && (
                    // Otherwise the card's keyboard drag sensor swallows Enter, Space and the arrows.
                    <div className="absolute inset-0" onKeyDown={(e) => e.stopPropagation()}>
                        <PdfPreviewCard
                            file={pdf.file}
                            name={pdf.name}
                            pageCount={pdf.pageCount}
                            rotation={rotation}
                            triggerClassName="size-full"
                        />
                    </div>
                )}
            </div>

            <p className="pointer-events-none mt-2 w-full truncate font-medium text-ink" title={pdf.name}>
                {index + 1}. {pdf.name}
            </p>
            <p className="pointer-events-none text-[0.9375rem] text-gray-600 tabular-nums">
                {pdf.pageCount} {pdf.pageCount === 1 ? 'page' : 'pages'}, {formatSize(pdf.size)}
                {pdf.rotation !== 0 && `, turned ${pdf.rotation}°`}
            </p>

            <div className="flex gap-4">
                <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    // Otherwise the card's keyboard drag sensor swallows Enter and Space.
                    onKeyDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onRotate?.(pdf.id);
                    }}
                    className="link-action"
                    aria-label={`Rotate ${pdf.name}`}
                    title="Rotate 90°"
                >
                    Rotate
                </button>
                <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    // Otherwise the card's keyboard drag sensor swallows Enter and Space.
                    onKeyDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove?.(pdf.id);
                    }}
                    className="link-action"
                    aria-label={`Remove ${pdf.name}`}
                >
                    Remove
                </button>
            </div>
        </div>
    );
}
