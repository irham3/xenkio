import { useEffect, useState } from 'react';

export interface ImageSize {
    width: number;
    height: number;
}

/** Intrinsic size of an image URL; null until it loads, or if it cannot be drawn. */
export function useImageSize(src: string | null): ImageSize | null {
    const [loaded, setLoaded] = useState<{ src: string; size: ImageSize | null } | null>(null);
    useEffect(() => {
        if (!src) return;
        let live = true;
        const img = new window.Image();
        // An SVG with no width, height or viewBox reports 0; show it square.
        img.onload = () =>
            live && setLoaded({ src, size: { width: img.naturalWidth || 1, height: img.naturalHeight || 1 } });
        img.onerror = () => live && setLoaded({ src, size: null });
        img.src = src;
        return () => {
            live = false;
        };
    }, [src]);
    return loaded?.src === src ? loaded.size : null;
}
