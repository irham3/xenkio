'use client';

import { useEffect, useRef } from 'react';

const OWNS_KEYS =
    'input, textarea, select, [contenteditable="true"], [role="slider"], [role="dialog"], [aria-roledescription="sortable"]';
const ACTIVATABLE = 'button, a, summary, [role="button"], [role="switch"], [role="tab"]';

function isShortcutBlocked(event: KeyboardEvent): boolean {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return true;
    if (!(event.target instanceof Element)) return false;
    if (event.target.closest(OWNS_KEYS)) return true;
    // Space and Enter already click a focused control.
    return (event.key === ' ' || event.key === 'Enter') && event.target.closest(ACTIVATABLE) !== null;
}

/** Page-wide shortcuts keyed by lower-cased `KeyboardEvent.key`. */
export function useShortcuts(bindings: Record<string, () => void>): void {
    const bindingsRef = useRef(bindings);

    useEffect(() => {
        bindingsRef.current = bindings;
    });

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (isShortcutBlocked(event)) return;
            const action = bindingsRef.current[event.key.toLowerCase()];
            if (!action) return;
            event.preventDefault();
            if (!(event.repeat && event.key === ' ')) action();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);
}
