'use client';

import { ArrowClockwise, X, SpinnerGap, DotsSixVertical } from '@phosphor-icons/react/dist/ssr';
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
                isOverlay
                    ? 'relative group w-60'
                    : 'relative group w-[calc(50%-8px)] sm:w-[calc(33.333%-11px)] md:w-[calc(25%-12px)]',
                'panel p-3',
                'transition-[box-shadow,background-color,border-color] duration-200',
                'flex flex-col items-center text-center ',
                isOverlay
                    ? 'cursor-grabbing shadow-lift z-50'
                    : 'hover:shadow-lift hover:border-primary-300 cursor-move',
            )}
        >
            {/* Drag Handle Indicator */}
            <div
                className={cn(
                    'absolute top-2 left-1/2 -translate-x-1/2 transition-opacity',
                    isOverlay ? 'hidden' : 'opacity-0 group-hover:opacity-100',
                )}
            >
                <DotsSixVertical className="w-4 h-4 text-gray-500" weight="bold" />
            </div>

            {/* Order Badge */}
            <div className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-primary text-white text-xs font-semibold flex items-center justify-center shadow-soft z-10">
                {index + 1}
            </div>

            {/* Action Buttons */}
            <div
                className={cn(
                    'absolute -top-2 -right-2 flex items-center gap-1 transition-colors z-10 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100',
                )}
            >
                <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    // Otherwise the card's keyboard drag sensor swallows Enter and Space.
                    onKeyDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onRotate?.(pdf.id);
                    }}
                    className="relative w-8 h-8 rounded-full bg-surface border border-gray-200 after:absolute after:-inset-1.5 text-gray-500 hover:text-brand hover:border-primary-200 flex items-center justify-center shadow-soft cursor-pointer"
                    aria-label={`Rotate ${pdf.name}`}
                    title="Rotate 90°"
                >
                    <ArrowClockwise className="w-3 h-3" weight="bold" />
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
                    className="relative w-8 h-8 rounded-full bg-surface border border-gray-200 after:absolute after:-inset-1.5 text-gray-500 hover:text-error-600 hover:border-red-200 flex items-center justify-center shadow-soft cursor-pointer"
                    aria-label={`Remove ${pdf.name}`}
                    title="Remove"
                >
                    <X className="w-3.5 h-3.5" weight="bold" />
                </button>
            </div>

            {/* PDF Preview */}
            <div className="w-full aspect-3/4 rounded-xl bg-gray-100 flex items-center justify-center mb-3 mt-2 relative overflow-hidden">
                {pdf.thumbnailUrl ? (
                    <Image
                        src={pdf.thumbnailUrl}
                        alt={`Preview of ${pdf.name}`}
                        fill
                        unoptimized
                        className="object-cover rounded-xl pointer-events-none"
                    />
                ) : (
                    <>
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
                            <SpinnerGap weight="bold" className="w-6 h-6 text-gray-300 animate-spin" />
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
                            triggerClassName="size-full rounded-xl"
                        />
                    </div>
                )}
                {/* Page count overlay */}
                <div className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-black/60 text-xs font-medium text-white pointer-events-none">
                    {pdf.pageCount} {pdf.pageCount === 1 ? 'page' : 'pages'}
                </div>
                {/* Rotation indicator */}
                {pdf.rotation !== 0 && (
                    <div className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-primary text-xs font-medium text-white pointer-events-none">
                        {pdf.rotation}°
                    </div>
                )}
            </div>

            {/* File Info */}
            <div className="w-full space-y-0.5 pointer-events-none">
                <p className="text-sm font-medium text-ink truncate" title={pdf.name}>
                    {pdf.name}
                </p>
                <p className="font-mono text-xs text-gray-600">{formatSize(pdf.size)}</p>
            </div>
        </div>
    );
}
