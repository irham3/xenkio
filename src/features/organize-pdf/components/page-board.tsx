'use client';

import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react';
import {
    DndContext,
    DragOverlay,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    closestCenter,
    useSensor,
    useSensors,
    type Announcements,
    type DragEndEvent,
    type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { LIST_DRAG } from '@/lib/list-drag';
import { MotionConfig } from 'motion/react';
import { BoardPage, dropTarget, rangeBetween } from '../lib/board';
import { nearestInDirection, type Direction } from '../lib/spatial';
import { OrganizeFile } from '../types';
import { PageCardBody, SortablePageCard, pageLabel } from './page-card';

/** Above this many pages, reorders snap instead of gliding, to keep big boards responsive. */
const LAYOUT_ANIMATION_LIMIT = 120;

const VERTICAL: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down' };

interface PageBoardProps {
    pages: BoardPage[];
    files: OrganizeFile[];
    selected: ReadonlySet<string>;
    anchor: string | null;
    focusId: string | null;
    thumbnail: (fileId: string, pageIndex: number) => Promise<string>;
    onSelect: (ids: Iterable<string>, anchor: string | null) => void;
    onToggle: (id: string) => void;
    onFocus: (id: string) => void;
    onMove: (ids: ReadonlySet<string>, target: number) => void;
    onRotate: (ids: ReadonlySet<string>, delta: number) => void;
    onDelete: (ids: ReadonlySet<string>) => void;
    /** True while a drag owns the order, so Motion does not animate the drop a second time. */
    dragged: boolean;
    onDragStateChange: (dragged: boolean) => void;
}

export function PageBoard({
    pages,
    files,
    selected,
    anchor,
    focusId,
    thumbnail,
    onSelect,
    onToggle,
    onFocus,
    onMove,
    onRotate,
    onDelete,
    dragged,
    onDragStateChange,
}: PageBoardProps) {
    const [activeId, setActiveId] = useState<string | null>(null);
    const fileById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files]);
    const positionOf = useMemo(() => new Map(pages.map((page, i) => [page.id, i + 1])), [pages]);

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
        // Press and hold, so a swipe still scrolls the page.
        useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
        // Space stays free for selecting; Enter picks a page up and drops it.
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
            keyboardCodes: { start: ['Enter'], cancel: ['Escape'], end: ['Enter', 'Space'] },
        }),
    );

    const moving = (id: string): ReadonlySet<string> =>
        selected.has(id) && selected.size > 1 ? selected : new Set([id]);

    const describe = (id: string | number) => {
        const page = pages.find((item) => item.id === id);
        return page ? pageLabel(page, page.kind === 'page' ? fileById.get(page.fileId) : undefined) : 'page';
    };
    const announcements: Announcements = {
        onDragStart: ({ active }) => `Picked up ${describe(active.id)}, position ${positionOf.get(String(active.id))}.`,
        onDragOver: ({ over }) => (over ? `Over position ${positionOf.get(String(over.id))}.` : 'Not over a page.'),
        onDragEnd: ({ over }) => (over ? `Dropped at position ${positionOf.get(String(over.id))}.` : 'Dropped.'),
        onDragCancel: () => 'Move cancelled.',
    };

    /** Moves keyboard focus to a page, found from the page that has it now. */
    const focusPage = (id: string, from: HTMLElement) => {
        onFocus(id);
        const node = from.closest('[role="listbox"]')?.querySelector<HTMLElement>(`[data-page-id="${CSS.escape(id)}"]`);
        node?.focus();
        node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };

    const handleSelect = (id: string, event: MouseEvent | KeyboardEvent) => {
        onFocus(id);
        // A phone has no modifier keys, so a tap adds or removes the page instead of replacing the selection.
        const touch = 'pointerType' in event.nativeEvent && event.nativeEvent.pointerType === 'touch';
        if (event.shiftKey) onSelect(rangeBetween(pages, anchor ?? focusId, id), anchor ?? focusId);
        else if (event.metaKey || event.ctrlKey || touch) onToggle(id);
        else onSelect([id], id);
    };

    const handleKeyDown = (id: string, event: KeyboardEvent<HTMLDivElement>) => {
        if (activeId || event.target !== event.currentTarget || event.altKey) return;
        const index = pages.findIndex((page) => page.id === id);
        const modifier = event.metaKey || event.ctrlKey;

        let target: string | undefined;
        if (!modifier && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
            target = pages[index + (event.key === 'ArrowLeft' ? -1 : 1)]?.id;
        } else if (!modifier && VERTICAL[event.key]) {
            const nodes = [
                ...(event.currentTarget.closest('[role="listbox"]')?.querySelectorAll<HTMLElement>('[data-page-id]') ??
                    []),
            ].filter((node) => node.checkVisibility());
            const found = nearestInDirection(
                event.currentTarget.getBoundingClientRect(),
                nodes.map((node) => node.getBoundingClientRect()),
                VERTICAL[event.key],
            );
            target = found >= 0 ? nodes[found].dataset.pageId : undefined;
        } else if (!modifier && (event.key === 'Home' || event.key === 'End')) {
            target = (event.key === 'Home' ? pages[0] : pages[pages.length - 1])?.id;
        }

        if (target) {
            event.preventDefault();
            if (event.shiftKey) onSelect(rangeBetween(pages, anchor ?? id, target), anchor ?? id);
            focusPage(target, event.currentTarget);
            return;
        }

        if (event.key === ' ' && !modifier) {
            event.preventDefault();
            if (event.shiftKey) onSelect(rangeBetween(pages, anchor ?? id, id), anchor ?? id);
            else onToggle(id);
        } else if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            onDelete(moving(id));
        } else if (modifier && event.key.toLowerCase() === 'a') {
            event.preventDefault();
            onSelect(
                pages.map((page) => page.id),
                id,
            );
        } else if (event.key === 'Escape' && selected.size > 0) {
            event.preventDefault();
            onSelect([], null);
        }
    };

    const handleDragStart = ({ active }: DragStartEvent) => {
        setActiveId(String(active.id));
        onDragStateChange(true);
    };

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        setActiveId(null);
        if (!over || active.id === over.id) return;
        const ids = moving(String(active.id));
        onMove(ids, dropTarget(pages, String(active.id), String(over.id)));
    };

    const active = activeId ? pages.find((page) => page.id === activeId) : undefined;
    const activeCount = activeId ? moving(activeId).size : 0;
    const animateLayout = !dragged && pages.length <= LAYOUT_ANIMATION_LIMIT;

    const cardProps = (page: BoardPage) => ({
        page,
        position: positionOf.get(page.id) ?? 0,
        file: page.kind === 'page' ? fileById.get(page.fileId) : undefined,
        selected: selected.has(page.id),
        thumbnail,
        onSelect: handleSelect,
        onToggle,
        onRotate: (pageId: string, delta: number) => onRotate(new Set([pageId]), delta),
        onDelete: (pageId: string) => onDelete(new Set([pageId])),
        onKeyDown: handleKeyDown,
        animateLayout,
    });

    return (
        <MotionConfig reducedMotion="user">
            <DndContext
                {...LIST_DRAG}
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveId(null)}
                accessibility={{
                    announcements,
                    screenReaderInstructions: {
                        draggable:
                            'Arrow keys move between pages and Space selects. To move a page, press Enter, use the arrow keys, then press Enter again to drop it, or Escape to cancel.',
                    },
                }}
            >
                <SortableContext items={pages.map((page) => page.id)} strategy={rectSortingStrategy}>
                    <div
                        role="listbox"
                        aria-multiselectable="true"
                        aria-label="Pages"
                        className="grid grid-cols-3 gap-1 sm:gap-2 md:grid-cols-4 xl:grid-cols-5"
                    >
                        {pages.map((page) => (
                            <SortablePageCard key={page.id} {...cardProps(page)} focusable={page.id === focusId} />
                        ))}
                    </div>
                </SortableContext>
                <DragOverlay dropAnimation={null}>
                    {active ? (
                        <div className="rounded-xl bg-surface shadow-lift">
                            <PageCardBody
                                {...cardProps(active)}
                                focusable={false}
                                style={{ cursor: 'grabbing' }}
                                badge={
                                    activeCount > 1 ? (
                                        <span className="absolute -top-2 -right-2 grid h-7 min-w-7 place-items-center rounded-full bg-solid px-2 font-mono text-xs font-medium text-white tabular-nums">
                                            {activeCount}
                                        </span>
                                    ) : (
                                        <span hidden />
                                    )
                                }
                            />
                        </div>
                    ) : null}
                </DragOverlay>
            </DndContext>
        </MotionConfig>
    );
}
