import { AutoScrollActivator, TraversalOrder, type DndContextProps, type Modifier } from '@dnd-kit/core';

type Rect = Pick<DOMRect, 'top' | 'right' | 'bottom' | 'left'>;

/** The nearest move that keeps the item inside the list. */
export function keepInside(move: { x: number; y: number }, item: Rect, list: Rect) {
    const clamp = (value: number, toStart: number, toEnd: number) => Math.max(toStart, Math.min(toEnd, value));
    return {
        x: clamp(move.x, list.left - item.left, list.right - item.right),
        y: clamp(move.y, list.top - item.top, list.bottom - item.bottom),
    };
}

const stayInList: Modifier = ({ transform, draggingNodeRect, containerNodeRect }) =>
    draggingNodeRect && containerNodeRect
        ? { ...transform, ...keepInside(transform, draggingNodeRect, containerNodeRect) }
        : transform;

/**
 * For every sortable list. An item dragged out of a scrolling list stretches it, so the list scrolls without end.
 * Scrolling follows the item instead of the pointer, so the page stops where the list does,
 * and a list with its own scrollbar scrolls before the page.
 */
export const LIST_DRAG = {
    modifiers: [stayInList],
    autoScroll: { activator: AutoScrollActivator.DraggableRect, order: TraversalOrder.ReversedTreeOrder },
} satisfies Partial<DndContextProps>;
