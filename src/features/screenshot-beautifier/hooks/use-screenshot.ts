'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { detectSecrets } from '../lib/detect';
import { createCanvas } from '../lib/canvas';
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
        const { canvas, ctx } = createCanvas(bitmap.width, bitmap.height);
        ctx.drawImage(bitmap, 0, 0);
        return { canvas, name: file.name.replace(/\.[^.]+$/, '') || 'screenshot' };
    } finally {
        bitmap.close();
    }
}

/**
 * A copy of the screenshot with the boxes destroyed. Everything drawn or saved starts from this.
 * Only the pixels around each box are read, so a huge picture does not need a second full buffer.
 */
function applyBoxes(source: HTMLCanvasElement, rects: Rect[], style: RedactStyle) {
    if (rects.length === 0) return source;
    const { canvas, ctx } = createCanvas(source.width, source.height);
    ctx.drawImage(source, 0, 0);
    for (const rect of rects) {
        // Two pixels more on every side: the blur takes its colours from there.
        const left = Math.max(0, Math.floor(rect.x) - 2);
        const top = Math.max(0, Math.floor(rect.y) - 2);
        const width = Math.min(canvas.width, Math.ceil(rect.x + rect.width) + 2) - left;
        const height = Math.min(canvas.height, Math.ceil(rect.y + rect.height) + 2) - top;
        if (width <= 0 || height <= 0) continue;
        const pixels = ctx.getImageData(left, top, width, height);
        const local = (r: Rect) => ({ ...r, x: r.x - left, y: r.y - top });
        destroyRegions(pixels, rects.map(local), style, [local(rect)]);
        ctx.putImageData(pixels, left, top);
    }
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
            } catch (error) {
                const reason =
                    error instanceof Error && error.message.includes('memory')
                        ? error.message
                        : 'Choose a PNG, JPEG or WebP picture. A very large one may not fit in this browser.';
                toast.error(`${file.name} could not be opened. ${reason}`);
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

    const redacted = useMemo(() => {
        if (!shot) return null;
        try {
            return applyBoxes(
                shot.canvas,
                boxes.filter((box) => box.on).map((box) => box.rect),
                style,
            );
        } catch {
            // Never fall back to the picture with the secrets still in it.
            return null;
        }
    }, [shot, boxes, style]);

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
