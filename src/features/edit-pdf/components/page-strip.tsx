import { useEffect, useRef, type ReactNode } from 'react';
import {
    DndContext,
    MouseSensor,
    TouchSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowClockwise, ArrowDown, ArrowUp, Copy, Trash } from '@phosphor-icons/react/dist/ssr';
import { PageCanvas, type LoadedPdf, type PageInfo } from '@/features/sign-pdf/placement';
import { ItemMenu } from '@/components/tools/item-menu';
import { LIST_DRAG } from '@/lib/list-drag';
import { cn } from '@/lib/utils';
import type { PageRef } from '../types';

interface PageStripProps {
    sources: LoadedPdf[];
    refs: PageRef[];
    pages: Record<number, PageInfo>;
    rotations: Record<number, number>;
    currentKey: number;
    onGo: (key: number) => void;
    onRotate: (key: number) => void;
    onDuplicate: (key: number) => void;
    onMove: (position: number, delta: -1 | 1) => void;
    onReorder: (from: number, to: number) => void;
    onRemove: (key: number) => void;
}

type DragHandle = ReturnType<typeof useSortable>['listeners'];

interface SortablePageProps {
    id: number;
    scrollTarget: boolean;
    scrollRef: React.RefObject<HTMLLIElement | null>;
    children: (handle: DragHandle) => ReactNode;
}

/** One draggable row. The drag handle goes on the thumbnail only, so the action buttons stay plain clicks. */
function SortablePage({ id, scrollTarget, scrollRef, children }: SortablePageProps) {
    const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
    return (
        <li
            ref={(node) => {
                setNodeRef(node);
                if (scrollTarget) scrollRef.current = node;
            }}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            data-dragging={isDragging || undefined}
            className={cn('relative flex flex-col items-center gap-1', isDragging && 'z-10 opacity-80')}
        >
            {children(listeners)}
        </li>
    );
}

/** Page thumbnails, drawn only when scrolled into view, so a file of hundreds of pages stays light. */
export function PageStrip({
    sources,
    refs,
    pages,
    rotations,
    currentKey,
    onGo,
    onRotate,
    onDuplicate,
    onMove,
    onReorder,
    onRemove,
}: PageStripProps) {
    const current = useRef<HTMLLIElement | null>(null);
    useEffect(() => {
        current.current?.scrollIntoView({ block: 'nearest' });
    }, [currentKey]);

    // A short drag distance (mouse) or press delay (touch) keeps plain clicks and strip scrolling working
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
    );

    const onDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;
        onReorder(
            refs.findIndex((r) => r.key === active.id),
            refs.findIndex((r) => r.key === over.id),
        );
    };

    return (
        <DndContext {...LIST_DRAG} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={refs.map((r) => r.key)} strategy={verticalListSortingStrategy}>
                <ol
                    data-lenis-prevent
                    className="scrollbar-hide flex h-full flex-col gap-3 overflow-y-auto p-3"
                    aria-label="Pages"
                >
                    {refs.map((ref, position) => {
                        const active = ref.key === currentKey;
                        const info = pages[ref.key];
                        return (
                            <SortablePage key={ref.key} id={ref.key} scrollTarget={active} scrollRef={current}>
                                {(handle) => (
                                    <>
                                        <div className="relative w-full">
                                            <button
                                                type="button"
                                                aria-current={active ? 'page' : undefined}
                                                aria-label={`Go to page ${position + 1}`}
                                                title="Click to open, drag to reorder"
                                                onClick={() => onGo(ref.key)}
                                                {...handle}
                                                className={cn(
                                                    'block w-full cursor-grab overflow-hidden rounded-lg border-2 bg-surface',
                                                    active ? 'border-primary' : 'border-gray-200 hover:border-gray-400',
                                                )}
                                            >
                                                <span
                                                    className="relative block w-full"
                                                    style={{ aspectRatio: `${info.width} / ${info.height}` }}
                                                >
                                                    {!ref.blank && (
                                                        <PageCanvas
                                                            doc={sources[ref.source].doc}
                                                            pageIndex={ref.index}
                                                            rotation={rotations[ref.key] ?? 0}
                                                            className="absolute inset-0"
                                                        />
                                                    )}
                                                </span>
                                            </button>
                                            <ItemMenu
                                                item={`page ${position + 1}`}
                                                className="top-1.5 right-1.5"
                                                actions={[
                                                    {
                                                        label: 'Rotate',
                                                        icon: ArrowClockwise,
                                                        onSelect: () => onRotate(ref.key),
                                                    },
                                                    {
                                                        label: 'Duplicate page',
                                                        icon: Copy,
                                                        onSelect: () => onDuplicate(ref.key),
                                                    },
                                                    {
                                                        label: 'Move up',
                                                        icon: ArrowUp,
                                                        onSelect: () => onMove(position, -1),
                                                        disabled: position === 0,
                                                    },
                                                    {
                                                        label: 'Move down',
                                                        icon: ArrowDown,
                                                        onSelect: () => onMove(position, 1),
                                                        disabled: position === refs.length - 1,
                                                    },
                                                    {
                                                        label: 'Delete page',
                                                        icon: Trash,
                                                        onSelect: () => onRemove(ref.key),
                                                        disabled: refs.length === 1,
                                                        danger: true,
                                                    },
                                                ]}
                                            />
                                        </div>
                                        <span
                                            className={cn(
                                                'text-sm tabular-nums',
                                                active ? 'font-semibold text-brand' : 'text-gray-600',
                                            )}
                                        >
                                            {position + 1}
                                        </span>
                                    </>
                                )}
                            </SortablePage>
                        );
                    })}
                </ol>
            </SortableContext>
        </DndContext>
    );
}
