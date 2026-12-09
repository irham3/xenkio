import { useCallback, useRef, useState } from 'react';

const MERGE_MS = 800;
const LIMIT = 100;

interface History<T> {
    past: T[];
    present: T;
    future: T[];
}

/**
 * Undo and redo for a value. Changes with the same `group` that follow each other quickly (a drag, a slider
 * moving) become one step, so undo goes back to where the gesture began.
 */
export function useHistory<T>(initial: T) {
    const [history, setHistory] = useState<History<T>>({ past: [], present: initial, future: [] });
    const last = useRef<{ group: string; at: number } | null>(null);

    const update = useCallback((change: (current: T) => T, group?: string) => {
        const now = Date.now();
        const merge = group !== undefined && last.current?.group === group && now - last.current.at < MERGE_MS;
        last.current = group === undefined ? null : { group, at: now };
        setHistory((h) => {
            const next = change(h.present);
            if (Object.is(next, h.present)) return h;
            if (merge) return { ...h, present: next };
            return { past: [...h.past, h.present].slice(-LIMIT), present: next, future: [] };
        });
    }, []);

    const undo = useCallback(() => {
        last.current = null;
        setHistory((h) =>
            h.past.length === 0
                ? h
                : { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] },
        );
    }, []);

    const redo = useCallback(() => {
        last.current = null;
        setHistory((h) =>
            h.future.length === 0
                ? h
                : { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) },
        );
    }, []);

    /** Starts over from a new value with no history, as when another video is opened. */
    const reset = useCallback((value: T) => {
        last.current = null;
        setHistory({ past: [], present: value, future: [] });
    }, []);

    return {
        value: history.present,
        update,
        undo,
        redo,
        reset,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
    };
}
