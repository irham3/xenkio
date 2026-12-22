'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'sonner';

export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

export const isString = (value: unknown): value is string => typeof value === 'string';

export const isArrayOf = <T>(value: unknown, guard: (item: unknown) => item is T): value is T[] =>
    Array.isArray(value) && value.every(guard);

function readStored<T>(key: string, isValid: (value: unknown) => value is T): T | null {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return null;
        const parsed: unknown = JSON.parse(raw);
        return isValid(parsed) ? parsed : null;
    } catch {
        return null; // bad JSON or blocked storage
    }
}

function removeStored(key: string) {
    try {
        localStorage.removeItem(key);
    } catch {
        // storage is unavailable altogether
    }
}

function writeStored(key: string, value: unknown): boolean {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        removeStored(key); // never restore an outdated copy later
        return false;
    }
}

/**
 * State restored from localStorage after mount (the static HTML renders `initial`) and saved on change.
 * `initial` and `isValid` must be module-level constants.
 */
export function usePersistentState<T>(
    key: string,
    initial: T,
    isValid: (value: unknown) => value is T,
): [T, Dispatch<SetStateAction<T>>] {
    const [state, setState] = useState(initial);
    const [isLoaded, setIsLoaded] = useState(false);
    const hasWarned = useRef(false);
    const flush = useRef<() => void>(() => {});

    useEffect(() => {
        const timer = setTimeout(() => {
            const stored = readStored(key, isValid);
            if (stored !== null) setState(stored);
            setIsLoaded(true);
        }, 0);
        return () => clearTimeout(timer);
    }, [key, isValid]);

    useEffect(() => {
        if (!isLoaded) return;
        const save = () => {
            // Nothing is kept while nothing was done, so an untouched tool does not look like saved work.
            if (JSON.stringify(state) === JSON.stringify(initial)) return removeStored(key);
            if (writeStored(key, state) || hasWarned.current) return;
            hasWarned.current = true;
            toast.warning('This data cannot be saved in the browser. It will be lost if you close the tab.');
        };
        flush.current = save;
        const timer = setTimeout(save, 400);
        window.addEventListener('pagehide', save);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('pagehide', save);
        };
    }, [key, initial, state, isLoaded]);

    // In-app navigation unmounts without a pagehide event.
    useEffect(() => () => flush.current(), []);

    return [state, setState];
}
