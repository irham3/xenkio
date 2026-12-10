'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { applyBoxes } from '../lib/apply';
import { createCanvas } from '../lib/canvas';
import { detectSecrets } from '../lib/detect';
import { MissingDownloadError } from '@/lib/downloads';
import { commit, emptyHistory, redo, setFound, undo, type History } from '../lib/history';
import type { Box, Rect, RedactStyle } from '../types';

export type Scan =
    { status: 'running'; progress: number } | { status: 'queued' | 'done' | 'stopped' | 'failed' | 'missing' };

export interface Screenshot {
    id: string;
    name: string;
    canvas: HTMLCanvasElement;
    thumbnail: string;
    history: History;
    scan: Scan;
}

const THUMBNAIL = 160;

async function open(file: File, id: string): Promise<Screenshot> {
    const bitmap = await createImageBitmap(file);
    try {
        const { canvas, ctx } = createCanvas(bitmap.width, bitmap.height);
        ctx.drawImage(bitmap, 0, 0);
        const scale = Math.min(1, THUMBNAIL / Math.max(bitmap.width, bitmap.height));
        const small = createCanvas(
            Math.max(1, Math.round(bitmap.width * scale)),
            Math.max(1, Math.round(bitmap.height * scale)),
        );
        small.ctx.drawImage(canvas, 0, 0, small.canvas.width, small.canvas.height);
        return {
            id,
            name: file.name.replace(/\.[^.]+$/, '') || 'screenshot',
            canvas,
            thumbnail: small.canvas.toDataURL(),
            history: emptyHistory,
            scan: { status: 'queued' },
        };
    } finally {
        bitmap.close();
    }
}

/** The screenshots, what was found in each and the boxes over them. */
export function useScreenshots() {
    const [items, setItems] = useState<Screenshot[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [style, setStyle] = useState<RedactStyle>('blur');
    const queue = useRef<{ id: string; canvas: HTMLCanvasElement }[]>([]);
    const active = useRef<{ id: string; controller: AbortController } | null>(null);
    const counter = useRef(0);
    /** Raised by "remove all", so pictures still opening are dropped. */
    const generation = useRef(0);

    const patch = useCallback((id: string, change: (item: Screenshot) => Partial<Screenshot>) => {
        setItems((current) => current.map((item) => (item.id === id ? { ...item, ...change(item) } : item)));
    }, []);

    /** Reads the queued screenshots one after another; the text reader is heavy. */
    const pump = useCallback(async () => {
        if (active.current) return;
        for (let job = queue.current.shift(); job; job = queue.current.shift()) {
            const { id, canvas } = job;
            const controller = new AbortController();
            active.current = { id, controller };
            patch(id, () => ({ scan: { status: 'running', progress: 0 } }));
            try {
                const found = await detectSecrets(canvas, controller.signal, (progress) =>
                    patch(id, () => ({ scan: { status: 'running', progress } })),
                );
                patch(id, (item) => ({ history: setFound(item.history, found), scan: { status: 'done' } }));
            } catch (error) {
                const status =
                    error instanceof MissingDownloadError
                        ? 'missing'
                        : controller.signal.aborted
                          ? 'stopped'
                          : 'failed';
                patch(id, () => ({ scan: { status } }));
            }
        }
        active.current = null;
    }, [patch]);

    const stopAll = useCallback(() => {
        queue.current = [];
        active.current?.controller.abort();
    }, []);
    useEffect(() => stopAll, [stopAll]);

    const load = useCallback(
        async (files: File[]) => {
            const mine = generation.current;
            let first = true;
            for (const file of files) {
                let next: Screenshot;
                try {
                    next = await open(file, `shot-${++counter.current}`);
                } catch (error) {
                    const reason =
                        error instanceof Error && error.message.includes('memory')
                            ? error.message
                            : 'Choose a PNG, JPEG or WebP picture. A very large one may not fit in this browser.';
                    toast.error(`${file.name} could not be opened. ${reason}`);
                    continue;
                }
                if (mine !== generation.current) return;
                setItems((current) => [...current, next]);
                if (first) setSelectedId(next.id);
                first = false;
                queue.current.push({ id: next.id, canvas: next.canvas });
                void pump();
            }
        },
        [pump],
    );

    const remove = (id: string) => {
        queue.current = queue.current.filter((job) => job.id !== id);
        if (active.current?.id === id) active.current.controller.abort();
        const rest = items.filter((item) => item.id !== id);
        setItems(rest);
        if (selected?.id === id) setSelectedId(rest[0]?.id ?? null);
    };

    const clear = () => {
        generation.current++;
        stopAll();
        setItems([]);
        setSelectedId(null);
    };

    const cancelScans = () => {
        const waiting = new Set(queue.current.map((job) => job.id));
        stopAll();
        setItems((current) =>
            current.map((item) => (waiting.has(item.id) ? { ...item, scan: { status: 'stopped' } } : item)),
        );
    };

    const rescan = () => {
        for (const item of items) {
            if (!['stopped', 'failed', 'missing'].includes(item.scan.status)) continue;
            queue.current.push({ id: item.id, canvas: item.canvas });
            patch(item.id, () => ({ scan: { status: 'queued' } }));
        }
        void pump();
    };

    const selected = items.find((item) => item.id === selectedId) ?? items[0] ?? null;

    /** Applies `change` to the boxes of the shown screenshot as one step that undo takes back. */
    const edit = (change: (boxes: Box[]) => Box[]) => {
        if (selected) patch(selected.id, (item) => ({ history: commit(item.history, change(item.history.boxes)) }));
    };

    const addBox = (rect: Rect) => {
        const id = `drawn-${++counter.current}`;
        edit((boxes) => [...boxes, { id, rect, found: null, on: true }]);
        return id;
    };
    const updateBox = (id: string, change: Partial<Box>) =>
        edit((boxes) => boxes.map((box) => (box.id === id ? { ...box, ...change } : box)));
    /** A step of a drag: part of the change that `beginDrag` opened. */
    const dragBox = (id: string, rect: Rect) => {
        if (!selected) return;
        patch(selected.id, (item) => ({
            history: { ...item.history, boxes: item.history.boxes.map((b) => (b.id === id ? { ...b, rect } : b)) },
        }));
    };
    const beginDrag = () => edit((boxes) => boxes);
    const removeBox = (id: string) => edit((boxes) => boxes.filter((box) => box.id !== id));

    /** One click over every screenshot. */
    const hideAll = () =>
        setItems((current) =>
            current.map((item) =>
                item.history.boxes.every((box) => box.on)
                    ? item
                    : {
                          ...item,
                          history: commit(
                              item.history,
                              item.history.boxes.map((box) => ({ ...box, on: true })),
                          ),
                      },
            ),
        );

    const step = (move: (history: History) => History) => {
        if (selected) patch(selected.id, (item) => ({ history: move(item.history) }));
    };

    const canvas = selected?.canvas;
    const boxes = selected?.history.boxes;
    const redacted = useMemo(() => {
        if (!canvas || !boxes) return null;
        try {
            return applyBoxes(canvas, boxes, style);
        } catch {
            // Never fall back to the picture with the secrets still in it.
            return null;
        }
    }, [canvas, boxes, style]);

    return {
        items,
        selected,
        select: setSelectedId,
        redacted,
        style,
        setStyle,
        load,
        remove,
        clear,
        cancelScans,
        rescan,
        addBox,
        updateBox,
        dragBox,
        beginDrag,
        removeBox,
        hideAll,
        undo: () => step(undo),
        redo: () => step(redo),
    };
}
