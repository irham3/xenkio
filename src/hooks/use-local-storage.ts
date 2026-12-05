import { useState, useCallback, useMemo, useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
    window.addEventListener('storage', onChange);
    window.addEventListener('local-storage', onChange);

    return () => {
        window.removeEventListener('storage', onChange);
        window.removeEventListener('local-storage', onChange);
    };
}

function readRaw(key: string): string | null {
    try {
        return window.localStorage.getItem(key);
    } catch {
        // Storage can be blocked; behave as if nothing is stored.
        return null;
    }
}

function parseStored<T>(key: string, raw: string | null, fallback: T): T {
    try {
        return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
        console.warn(`Error reading localStorage key "${key}":`, error);
        return fallback;
    }
}

/**
 * Hook for syncing state with localStorage.
 * Like useState, only the first `initialValue` is used.
 */
export function useLocalStorage<T>(
    key: string,
    initialValue: T,
): [T, (value: T | ((val: T) => T)) => void, () => void] {
    const [initial] = useState(initialValue);

    // The server snapshot is null so the first client render matches the static HTML.
    const raw = useSyncExternalStore(
        subscribe,
        () => readRaw(key),
        () => null,
    );
    const storedValue = useMemo(() => parseStored(key, raw, initial), [key, raw, initial]);

    // Return a wrapped version of useState's setter function that persists to localStorage
    const setValue = useCallback(
        (value: T | ((val: T) => T)) => {
            if (typeof window === 'undefined') {
                console.warn(`Tried setting localStorage key "${key}" even though environment is not a client`);
                return;
            }

            try {
                // Allow value to be a function so we have the same API as useState
                const newValue = value instanceof Function ? value(parseStored(key, readRaw(key), initial)) : value;

                window.localStorage.setItem(key, JSON.stringify(newValue));

                // Notify every hook instance in this tab
                window.dispatchEvent(new Event('local-storage'));
            } catch (error) {
                console.warn(`Error setting localStorage key "${key}":`, error);
            }
        },
        [key, initial],
    );

    // Remove from local storage
    const removeValue = useCallback(() => {
        if (typeof window === 'undefined') {
            return;
        }

        try {
            window.localStorage.removeItem(key);
            window.dispatchEvent(new Event('local-storage'));
        } catch (error) {
            console.warn(`Error removing localStorage key "${key}":`, error);
        }
    }, [key]);

    return [storedValue, setValue, removeValue];
}
