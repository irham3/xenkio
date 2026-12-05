import { useCallback, useSyncExternalStore } from 'react';

/**
 * Hook for responsive media queries
 */
export function useMediaQuery(query: string): boolean {
    const subscribe = useCallback(
        (onChange: () => void) => {
            const media = window.matchMedia(query);
            media.addEventListener('change', onChange);
            return () => media.removeEventListener('change', onChange);
        },
        [query],
    );

    // The server snapshot is false so the first client render matches the static HTML.
    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
        () => false,
    );
}

// Preset breakpoints matching Tailwind defaults
export function useBreakpoint() {
    const isSm = useMediaQuery('(min-width: 640px)');
    const isMd = useMediaQuery('(min-width: 768px)');
    const isLg = useMediaQuery('(min-width: 1024px)');
    const isXl = useMediaQuery('(min-width: 1280px)');
    const is2xl = useMediaQuery('(min-width: 1536px)');

    return { isSm, isMd, isLg, isXl, is2xl };
}
