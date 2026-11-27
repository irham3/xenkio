'use client';

import { useSyncExternalStore } from 'react';

export interface StoredValue<T> {
    read: () => T;
    write: (update: (previous: T) => T) => void;
    subscribe: (listener: () => void) => () => void;
    fallback: T;
}

/** A localStorage-backed value. `parse` must turn any JSON into a valid T. */
export function createStoredValue<T>(key: string, fallback: T, parse: (raw: unknown) => T): StoredValue<T> {
    let cached: { value: T } | null = null;
    const listeners = new Set<() => void>();

    const read = () => {
        if (!cached) {
            let value = fallback;
            try {
                const raw = localStorage.getItem(key);
                if (raw !== null) value = parse(JSON.parse(raw));
            } catch {
                // Corrupt JSON or blocked storage: start from the defaults.
            }
            cached = { value };
        }
        return cached.value;
    };

    return {
        fallback,
        read,
        write: (update) => {
            const previous = read();
            const next = update(previous);
            if (next === previous) return;
            cached = { value: next };
            try {
                localStorage.setItem(key, JSON.stringify(next));
            } catch {
                // Quota or private mode: the value still lives in memory.
            }
            listeners.forEach((listener) => listener());
        },
        subscribe: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}

/** Renders the fallback during hydration, then the stored value. */
export function useStoredValue<T>(store: StoredValue<T>): T {
    return useSyncExternalStore(store.subscribe, store.read, () => store.fallback);
}
