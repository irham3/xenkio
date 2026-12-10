'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { KIND_NAMES } from '../constants';
import { boxFromPoints } from '../lib/layout';
import { renderScene, type Scene } from '../lib/render';
import type { Box, Rect } from '../types';

/** Sharp enough on a high-density screen without painting a 4K canvas on every slider step. */
const PREVIEW_WIDTH = 1600;

interface PreviewProps {
    scene: Scene;
    boxes: Box[];
    drawing: boolean;
    onDraw: (rect: Rect) => void;
    onChange: (id: string, change: Partial<Box>) => void;
    onRemove: (id: string) => void;
}

type Point = { x: number; y: number };

export function Preview({ scene, boxes, drawing, onDraw, onChange, onRemove }: PreviewProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [draft, setDraft] = useState<{ from: Point; to: Point } | null>(null);
    const { layout, image, settings } = scene;

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        const device = Math.min(1, PREVIEW_WIDTH / Math.max(layout.width, layout.height));
        canvas.width = Math.max(1, Math.round(layout.width * device));
        canvas.height = Math.max(1, Math.round(layout.height * device));
        renderScene(ctx, scene, device);
    }, [scene, layout]);

    const percent = (rect: Rect) => ({
        left: `${((layout.image.x + rect.x * layout.scale) / layout.width) * 100}%`,
        top: `${((layout.image.y + rect.y * layout.scale) / layout.height) * 100}%`,
        width: `${((rect.width * layout.scale) / layout.width) * 100}%`,
        height: `${((rect.height * layout.scale) / layout.height) * 100}%`,
    });

    /** A pointer position in screenshot pixels. */
    const point = (event: PointerEvent<HTMLDivElement>): Point => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - bounds.left) / bounds.width) * layout.width;
        const y = ((event.clientY - bounds.top) / bounds.height) * layout.height;
        return { x: (x - layout.image.x) / layout.scale, y: (y - layout.image.y) / layout.scale };
    };
    const rectOf = ({ from, to }: { from: Point; to: Point }) => boxFromPoints(from, to, image.width, image.height);

    const keys = (event: KeyboardEvent, box: Box) => {
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            if (box.found) onChange(box.id, { on: false });
            else onRemove(box.id);
            return;
        }
        const step = Math.max(1, Math.round(image.width / 200));
        const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[
            event.key
        ];
        if (!move) return;
        event.preventDefault();
        const [dx, dy] = move;
        const { x, y, width, height } = box.rect;
        // Shift resizes from the bottom right corner.
        onChange(box.id, {
            rect: event.shiftKey
                ? { x, y, width: Math.max(4, width + dx), height: Math.max(4, height + dy) }
                : { x: x + dx, y: y + dy, width, height },
        });
    };

    return (
        <div
            className={cn(
                'relative mx-auto w-full overflow-hidden rounded-lg',
                settings.background.kind === 'transparent' &&
                    'bg-[repeating-conic-gradient(#d9d9d9_0_25%,#ffffff_0_50%)] bg-size-[20px_20px]',
                drawing && 'cursor-crosshair touch-none select-none',
            )}
            style={{
                aspectRatio: `${layout.width} / ${layout.height}`,
                maxWidth: `${(70 * layout.width) / layout.height}vh`,
            }}
            onPointerDown={(event) => {
                if (!drawing || event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                const from = point(event);
                setDraft({ from, to: from });
            }}
            onPointerMove={(event) => {
                if (draft) setDraft({ from: draft.from, to: point(event) });
            }}
            onPointerUp={(event) => {
                if (!draft) return;
                const rect = rectOf({ from: draft.from, to: point(event) });
                setDraft(null);
                if (rect.width >= 4 && rect.height >= 4) onDraw(rect);
            }}
            onPointerCancel={() => setDraft(null)}
        >
            <canvas
                ref={canvasRef}
                className="absolute inset-0 h-full w-full"
                role="img"
                aria-label="Preview of the finished picture"
            />
            {boxes.map((box) => {
                const what = box.found ? KIND_NAMES[box.found.kind] : 'Box you drew';
                return (
                    <button
                        key={box.id}
                        id={`box-${box.id}`}
                        type="button"
                        aria-pressed={box.on}
                        aria-label={`${what}, ${box.on ? 'hidden' : 'still visible'}`}
                        title={what}
                        onClick={() => !drawing && box.found && onChange(box.id, { on: !box.on })}
                        onKeyDown={(event) => keys(event, box)}
                        className={cn(
                            'absolute cursor-pointer rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                            box.on
                                ? 'hover:outline-1 hover:outline-white'
                                : 'border-2 border-dashed border-amber-500 bg-amber-400/20',
                        )}
                        style={percent(box.rect)}
                    />
                );
            })}
            {draft && (
                <span
                    className="absolute border-2 border-dashed border-amber-500 bg-amber-400/20"
                    style={percent(rectOf(draft))}
                />
            )}
        </div>
    );
}
