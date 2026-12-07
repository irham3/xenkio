'use client';

import { type RefObject, useCallback, useEffect, useState, useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
};

/**
 * Element fullscreen with a fallback for browsers without it (iPhone Safari): when
 * `isPseudo` is true the caller must stretch the element over the viewport.
 */
export function useFullscreen(ref: RefObject<HTMLElement | null>) {
    const [isNative, setIsNative] = useState(false);
    const [isPseudo, setIsPseudo] = useState(false);
    const isSupported = useSyncExternalStore(
        subscribe,
        () => Boolean(document.fullscreenEnabled),
        () => false,
    );

    useEffect(
        () =>
            subscribe(() => {
                setIsNative(document.fullscreenElement !== null && document.fullscreenElement === ref.current);
            }),
        [ref],
    );

    useEffect(() => {
        if (!isPseudo) return;
        const previousOverflow = document.body.style.overflow;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsPseudo(false);
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [isPseudo]);

    const toggle = useCallback(() => {
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => undefined);
        } else if (isPseudo || !document.fullscreenEnabled) {
            setIsPseudo(!isPseudo);
        } else {
            ref.current?.requestFullscreen().catch(() => setIsPseudo(true));
        }
    }, [isPseudo, ref]);

    return { isFullscreen: isNative || isPseudo, isPseudo, isSupported, toggle };
}
