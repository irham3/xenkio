'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { detectSecrets } from '../lib/detect';
import { MAX_PIXELS, MAX_SIDE, outputScale } from '../lib/layout';
import { destroyRegions } from '../lib/redact';
import type { Box, Rect, RedactStyle } from '../types';

export interface Screenshot {
    canvas: HTMLCanvasElement;
    name: string;
}

export type Scan = { status: 'running'; progress: number } | { status: 'done' } | { status: 'stopped' | 'failed' };

async function open(file: File): Promise<Screenshot> {
    const bitmap = await createImageBitmap(file);
    try {
        const scale = outputScale(bitmap.width, bitmap.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(bitmap.width * scale));
        canvas.height = Math.max(1, Math.floor(bitmap.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no canvas');
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        if (scale < 1)
            toast.info(`Large picture: it was reduced to fit ${MAX_SIDE} px and ${MAX_PIXELS / 1e6} megapixels.`);
        return { canvas, name: file.name.replace(/\.[^.]+$/, '') || 'screenshot' };
    } finally {
        bitmap.close();
    }
}

/** A copy of the screenshot with the boxes destroyed. Everything drawn or saved starts from this. */
function applyBoxes(source: HTMLCanvasElement, rects: Rect[], style: RedactStyle) {
    if (rects.length === 0) return source;
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    destroyRegions(pixels, rects, style);
    ctx.putImageData(pixels, 0, 0);
    return canvas;
}

/** The screenshot, what was found in it and the boxes over it. */
export function useScreenshot() {
    const [shot, setShot] = useState<Screenshot | null>(null);
    const [boxes, setBoxes] = useState<Box[]>([]);
    const [style, setStyle] = useState<RedactStyle>('blur');
    const [scan, setScan] = useState<Scan>({ status: 'done' });
    const running = useRef<AbortController | null>(null);
    const request = useRef(0);
    const drawn = useRef(0);

    const stopScan = useCallback(() => {
        running.current?.abort();
        running.current = null;
    }, []);
    useEffect(() => stopScan, [stopScan]);

    const read = useCallback(
        (canvas: HTMLCanvasElement) => {
            stopScan();
            const controller = new AbortController();
            running.current = controller;
            setScan({ status: 'running', progress: 0 });
            detectSecrets(canvas, controller.signal, (progress) => setScan({ status: 'running', progress }))
                .then((found) => {
                    if (controller.signal.aborted) return;
                    setBoxes((current) => [...current.filter((box) => !box.found), ...found]);
                    setScan({ status: 'done' });
                })
                .catch(() => {
                    if (!controller.signal.aborted) setScan({ status: 'failed' });
                });
        },
        [stopScan],
    );

    const load = useCallback(
        async (file: File) => {
            const mine = ++request.current;
            let next: Screenshot;
            try {
                next = await open(file);
            } catch {
                toast.error(`${file.name} could not be opened. Choose a PNG, JPEG or WebP picture.`);
                return;
            }
            // A newer picture was chosen while this one was opening.
            if (mine !== request.current) return;
            setShot(next);
            setBoxes([]);
            read(next.canvas);
        },
        [read],
    );

    const clear = useCallback(() => {
        request.current++;
        stopScan();
        setShot(null);
        setBoxes([]);
        setScan({ status: 'done' });
    }, [stopScan]);

    const cancelScan = () => {
        stopScan();
        setScan({ status: 'stopped' });
    };

    const addBox = (rect: Rect) => {
        const id = `drawn-${++drawn.current}`;
        setBoxes((current) => [...current, { id, rect, found: null, on: true }]);
        return id;
    };
    const updateBox = (id: string, change: Partial<Box>) =>
        setBoxes((current) => current.map((box) => (box.id === id ? { ...box, ...change } : box)));
    const removeBox = (id: string) => setBoxes((current) => current.filter((box) => box.id !== id));
    const hideAll = () => setBoxes((current) => current.map((box) => ({ ...box, on: true })));

    const redacted = useMemo(
        () =>
            shot &&
            applyBoxes(
                shot.canvas,
                boxes.filter((box) => box.on).map((box) => box.rect),
                style,
            ),
        [shot, boxes, style],
    );

    return {
        shot,
        redacted,
        boxes,
        style,
        setStyle,
        scan,
        load,
        clear,
        cancelScan,
        rescan: () => shot && read(shot.canvas),
        addBox,
        updateBox,
        removeBox,
        hideAll,
    };
}
