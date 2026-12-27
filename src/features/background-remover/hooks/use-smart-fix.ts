import { useCallback, useEffect, useRef, useState } from 'react';
import { context2d, createCanvas } from '@/lib/canvas-image';
import {
    findFlaws,
    fixAt,
    GUIDE_SIDE,
    type ClickFix,
    type ClickOptions,
    type Flaws,
    type Guide,
} from '../lib/smart-fix';

/** Pause, in milliseconds, after an edit before the cut-out is checked again. */
const SETTLE = 250;
/** Pause before the part under a resting pointer is worked out. */
const REST = 40;

const shrunk = (source: CanvasImageSource, width: number, height: number) => {
    const context = context2d(createCanvas(width, height));
    context.drawImage(source, 0, 0, width, height);
    return context.getImageData(0, 0, width, height).data;
};

/** Watches the cut-out for parts that went missing and for leftovers, and says what a click would change. */
export function useSmartFix() {
    const guide = useRef<Guide | null>(null);
    const first = useRef<Flaws | undefined>(undefined);
    const timer = useRef(0);
    const hovering = useRef(0);
    const [flaws, setFlaws] = useState<Flaws | null>(null);
    const [preview, setPreview] = useState<ClickFix | null>(null);
    const [guideSize, setGuideSize] = useState<{ width: number; height: number } | null>(null);

    useEffect(
        () => () => {
            window.clearTimeout(timer.current);
            window.clearTimeout(hovering.current);
        },
        [],
    );

    const open = useCallback((photo: CanvasImageSource, cutout: HTMLCanvasElement) => {
        const scale = Math.min(1, GUIDE_SIDE / Math.max(cutout.width, cutout.height));
        const width = Math.max(1, Math.round(cutout.width * scale));
        const height = Math.max(1, Math.round(cutout.height * scale));
        first.current = undefined;
        guide.current = {
            width,
            height,
            photo: shrunk(photo, width, height),
            alpha: new Uint8Array(width * height),
        };
        setGuideSize({ width, height });
    }, []);

    /** Reads the cut-out again after an edit. */
    const refresh = useCallback((cutout: HTMLCanvasElement) => {
        window.clearTimeout(timer.current);
        window.clearTimeout(hovering.current);
        setPreview(null);
        timer.current = window.setTimeout(() => {
            const current = guide.current;
            if (!current) return;
            const pixels = shrunk(cutout, current.width, current.height);
            const alpha = Uint8Array.from(current.alpha, (_, i) => pixels[i * 4 + 3]);
            guide.current = { ...current, alpha };
            const found = findFlaws(guide.current, first.current);
            first.current ??= found;
            setFlaws(found);
        }, SETTLE);
    }, []);

    /** `u` and `v` run from 0 to 1 across the picture. */
    const at = useCallback(
        (u: number, v: number, options: ClickOptions) =>
            guide.current && flaws
                ? fixAt(guide.current, flaws, u * guide.current.width, v * guide.current.height, options)
                : null,
        [flaws],
    );

    const hover = useCallback(
        (u: number, v: number, options: ClickOptions) => {
            window.clearTimeout(hovering.current);
            hovering.current = window.setTimeout(() => setPreview(at(u, v, options)), REST);
        },
        [at],
    );

    const clearPreview = useCallback(() => {
        window.clearTimeout(hovering.current);
        setPreview(null);
    }, []);

    return { guide, guideSize, flaws, preview, open, refresh, at, hover, clearPreview };
}
