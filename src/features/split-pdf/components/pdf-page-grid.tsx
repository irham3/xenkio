'use client';

import { LIST_DRAG } from '@/lib/list-drag';
import { cn } from '@/lib/utils';
import { ArrowClockwise, Check } from '@phosphor-icons/react/dist/ssr';
import { ItemMenu } from '@/components/tools/item-menu';
import { PdfPageThumbnail } from './pdf-page-thumbnail';
import { PageRotations, PdfFile } from '../types';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    rectSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface PdfPageGridProps {
    pdf: PdfFile;
    selectedPages: number[];
    selectable: boolean;
    pageOrder: number[]; // 1-based page numbers
    onTogglePage: (pageNumber: number) => void;
    onReorder: (newOrder: number[]) => void;
    rotations: PageRotations;
    onRotatePage: (pageNumber: number) => void;
}

interface SortablePageItemProps {
    pageNum: number;
    isSelected: boolean;
    selectable: boolean;
    onToggle: (pageNum: number) => void;
    rotation: number;
    onRotate: (pageNum: number) => void;
    pdf: PdfFile;
}

function SortablePageItem({
    pageNum,
    isSelected,
    selectable,
    onToggle,
    rotation,
    onRotate,
    pdf,
}: SortablePageItemProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: pageNum });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : 'auto',
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            onClick={() => {
                onToggle(pageNum);
            }}
            data-dragging={isDragging || undefined}
            className={cn(
                'theme-fixed relative aspect-3/4 cursor-grab bg-white shadow-lift select-none',
                isSelected && 'outline-4 outline-offset-2 outline-primary',
            )}
        >
            <div className="absolute bottom-2 left-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-full bg-[#0a1a2a] px-1.5 text-[0.9375rem] font-medium text-white">
                {pageNum}
            </div>

            {/* Selection Checkbox */}
            {selectable && (
                <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`Select page ${pageNum}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggle(pageNum);
                    }}
                    // Otherwise the card's keyboard drag sensor swallows Enter and Space.
                    onKeyDown={(e) => e.stopPropagation()}
                    className={cn(
                        'absolute top-3.5 left-3 z-10 flex size-7 cursor-pointer items-center justify-center rounded-full border-2 after:absolute after:-inset-2',
                        isSelected
                            ? 'border-primary bg-primary text-white'
                            : 'border-[#4a5568] bg-white text-transparent',
                    )}
                >
                    <Check className="w-3.5 h-3.5" weight="bold" />
                </button>
            )}

            <ItemMenu
                item={`page ${pageNum}`}
                actions={[{ label: 'Rotate', icon: ArrowClockwise, onSelect: () => onRotate(pageNum) }]}
            />

            <PdfPageThumbnail pdfDocument={pdf.preview?.document} pageNumber={pageNum} rotation={rotation} />
        </div>
    );
}

export function PdfPageGrid({
    pdf,
    selectedPages,
    selectable,
    pageOrder,
    onTogglePage,
    onReorder,
    rotations,
    onRotatePage,
}: PdfPageGridProps) {
    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: {
                distance: 5, // 5px movement required to start dragging, allows clicks
            },
        }),
        // Press and hold, so a swipe still scrolls the grid.
        useSensor(TouchSensor, {
            activationConstraint: { delay: 200, tolerance: 8 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = pageOrder.indexOf(Number(active.id));
            const newIndex = pageOrder.indexOf(Number(over.id));
            onReorder(arrayMove(pageOrder, oldIndex, newIndex));
        }
    }

    const selected = new Set(selectedPages);

    return (
        <DndContext {...LIST_DRAG} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <div className="grid max-h-[60vh] grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-5 overflow-y-auto p-2">
                <SortableContext items={pageOrder} strategy={rectSortingStrategy}>
                    {pageOrder.map((pageNum) => (
                        <SortablePageItem
                            key={pageNum}
                            pageNum={pageNum}
                            isSelected={selected.has(pageNum)}
                            selectable={selectable}
                            onToggle={onTogglePage}
                            rotation={rotations[pageNum] ?? 0}
                            onRotate={onRotatePage}
                            pdf={pdf}
                        />
                    ))}
                </SortableContext>
            </div>
        </DndContext>
    );
}
