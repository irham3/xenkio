import { useEffect, useState } from 'react';

const isEditable = (target: EventTarget | null) =>
    target instanceof HTMLElement && target.matches('input, textarea, select, [contenteditable="true"]');

/**
 * Whether the last reorder was a drag, plus the undo and redo shortcuts, which end that state.
 */
export function useBoardDrag(fileCount: number, undo: () => void, redo: () => void) {
    const [dragged, setDragged] = useState(false);

    // Undo and redo work from anywhere on the page except text fields.
    useEffect(() => {
        if (fileCount === 0) return;
        const onKey = (event: globalThis.KeyboardEvent) => {
            if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== 'z') return;
            if (isEditable(event.target) || event.defaultPrevented) return;
            event.preventDefault();
            setDragged(false);
            if (event.shiftKey) redo();
            else undo();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [fileCount, undo, redo]);

    return [dragged, setDragged] as const;
}
