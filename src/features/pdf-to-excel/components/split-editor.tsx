'use client';

import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { getPdfPage } from '@/lib/pdf-worker';
import type { Part } from '../lib/tables';

const SCALE = 2;
const PADDING = 12;

interface SplitEditorProps {
    document: PDFDocumentProxy;
    part: Part;
    splits: number[];
    onChange: (splits: number[]) => void;
}

/** The part of the page the table is on, with its column splits as lines that can be moved. */
export function SplitEditor({ document, part, splits, onChange }: SplitEditorProps) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const items = part.lines.flatMap((line) => line.items);
    const top = Math.max(0, Math.min(...items.map((item) => item.y - item.height)) - PADDING);
    const bottom = Math.max(...items.map((item) => item.y)) + PADDING;
    const left = Math.max(0, Math.min(...items.map((item) => item.x)) - PADDING);
    const right = Math.max(...items.map((item) => item.x + item.width)) + PADDING;

    useEffect(() => {
        let task: RenderTask | null = null;
        let stale = false;
        void getPdfPage(document, part.page).then((page) => {
            const target = canvas.current;
            if (stale || !target) return;
            target.width = Math.ceil((right - left) * SCALE);
            target.height = Math.ceil((bottom - top) * SCALE);
            task = page.render({
                canvas: target,
                viewport: page.getViewport({ scale: SCALE, offsetX: -left * SCALE, offsetY: -top * SCALE }),
            });
            // Cancelled when another part is shown before this one is drawn.
            task.promise.catch(() => undefined);
        });
        return () => {
            stale = true;
            task?.cancel();
        };
    }, [document, part.page, left, right, top, bottom]);

    const pointAt = (clientX: number) => {
        const box = frame.current?.getBoundingClientRect();
        if (!box) return left;
        return left + Math.min(1, Math.max(0, (clientX - box.left) / box.width)) * (right - left);
    };
    // Kept in order while dragging, so a line never jumps over its neighbour.
    const move = (index: number, x: number) => {
        const low = (splits[index - 1] ?? left) + 1;
        const high = (splits[index + 1] ?? right) - 1;
        onChange(splits.map((split, i) => (i === index ? Math.min(high, Math.max(low, x)) : split)));
    };
    const remove = (index: number) => onChange(splits.filter((_, i) => i !== index));

    const onKey = (event: KeyboardEvent, index: number) => {
        const step = event.shiftKey ? 10 : 1;
        if (event.key === 'ArrowLeft') move(index, splits[index] - step);
        else if (event.key === 'ArrowRight') move(index, splits[index] + step);
        else if (event.key === 'Delete' || event.key === 'Backspace') remove(index);
        else return;
        event.preventDefault();
    };
    const onDrag = (event: PointerEvent<HTMLDivElement>, index: number) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) move(index, pointAt(event.clientX));
    };
    const add = (event: MouseEvent) => onChange([...splits, pointAt(event.clientX)].sort((a, b) => a - b));

    return (
        <div ref={frame} className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
            <canvas ref={canvas} onDoubleClick={add} className="block w-full" />
            {splits.map((split, index) => (
                <div
                    key={index}
                    role="slider"
                    tabIndex={0}
                    aria-label={`Column split ${index + 1}`}
                    aria-orientation="horizontal"
                    aria-valuemin={Math.round(left)}
                    aria-valuemax={Math.round(right)}
                    aria-valuenow={Math.round(split)}
                    onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                    onPointerMove={(event) => onDrag(event, index)}
                    onKeyDown={(event) => onKey(event, index)}
                    className="group absolute inset-y-0 w-4 -translate-x-1/2 cursor-col-resize touch-none focus:outline-none"
                    style={{ left: `${((split - left) / (right - left)) * 100}%` }}
                >
                    <span className="mx-auto block h-full w-0.5 bg-primary group-focus-visible:w-1" />
                </div>
            ))}
        </div>
    );
}
