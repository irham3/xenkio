'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { clampToPage, type Rect } from '../lib/geometry';
import type { BoxColor, RedactBox } from '../types';

type Handle = 'move' | 'nw' | 'ne' | 'sw' | 'se';

interface Drag {
    id: string | null;
    handle: Handle | 'draw';
    startX: number;
    startY: number;
    origin: Rect;
    rect: Rect;
}

interface BoxLayerProps {
    page: { width: number; height: number };
    /** Screen pixels per point. */
    scale: number;
    boxes: RedactBox[];
    candidates: RedactBox[];
    selectedId: string | null;
    color: BoxColor;
    drawing: boolean;
    helpId: string;
    onSelect: (id: string | null) => void;
    onCreate: (rect: Rect) => void;
    onChange: (id: string, rect: Rect, key?: string) => void;
    onDelete: (id: string) => void;
    onAccept: (id: string) => void;
    onReject: (id: string) => void;
}

const MIN = 3;
const CORNERS: Handle[] = ['nw', 'ne', 'sw', 'se'];

function resize(origin: Rect, handle: Handle, dx: number, dy: number): Rect {
    if (handle === 'move') return { ...origin, x: origin.x + dx, y: origin.y + dy };
    const left = handle === 'nw' || handle === 'sw' ? origin.x + dx : origin.x;
    const right = handle === 'ne' || handle === 'se' ? origin.x + origin.width + dx : origin.x + origin.width;
    const top = handle === 'nw' || handle === 'ne' ? origin.y + dy : origin.y;
    const bottom = handle === 'sw' || handle === 'se' ? origin.y + origin.height + dy : origin.y + origin.height;
    return {
        x: Math.min(left, right),
        y: Math.min(top, bottom),
        width: Math.abs(right - left),
        height: Math.abs(bottom - top),
    };
}

const normalise = (a: { x: number; y: number }, b: { x: number; y: number }): Rect => ({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
});

/**
 * The boxes drawn over one page. Drag on the page to draw a box, drag a box to move it, drag a
 * corner to resize it. A focused box moves with the arrow keys and resizes with Alt and the
 * arrow keys; Delete removes it.
 */
export function BoxLayer(props: BoxLayerProps) {
    const { page, scale, boxes, candidates, selectedId, color, drawing, helpId } = props;
    const layerRef = useRef<HTMLDivElement>(null);
    const [drag, setDragState] = useState<Drag | null>(null);
    // Pointer up and lost capture both end a drag; the ref makes the second call a no-op.
    const dragRef = useRef<Drag | null>(null);
    const setDrag = (next: Drag | null) => {
        dragRef.current = next;
        setDragState(next);
    };

    const toPoints = (event: PointerEvent) => {
        const bounds = layerRef.current?.getBoundingClientRect();
        return bounds
            ? { x: (event.clientX - bounds.left) / scale, y: (event.clientY - bounds.top) / scale }
            : { x: 0, y: 0 };
    };

    const begin = (event: PointerEvent<HTMLElement>, id: string | null, handle: Drag['handle'], origin: Rect) => {
        if (event.button !== 0) return;
        if (handle === 'draw' && (!drawing || event.target !== event.currentTarget)) return;
        event.stopPropagation();
        event.preventDefault();
        layerRef.current?.setPointerCapture(event.pointerId);
        const { x, y } = toPoints(event);
        setDrag({ id, handle, startX: x, startY: y, origin, rect: origin });
        if (handle === 'draw') props.onSelect(null);
        else if (id) props.onSelect(id);
    };

    const move = (event: PointerEvent) => {
        const drag = dragRef.current;
        if (!drag) return;
        const { x, y } = toPoints(event);
        const rect =
            drag.handle === 'draw'
                ? normalise({ x: drag.startX, y: drag.startY }, { x, y })
                : resize(drag.origin, drag.handle, x - drag.startX, y - drag.startY);
        setDrag({ ...drag, rect: drag.handle === 'draw' ? rect : clampToPage(rect, page) });
    };

    const end = () => {
        const drag = dragRef.current;
        if (!drag) return;
        const { rect, id, handle, origin } = drag;
        setDrag(null);
        if (handle === 'draw') {
            if (rect.width >= MIN && rect.height >= MIN) props.onCreate(clampToPage(rect, page));
        } else if (id && (['x', 'y', 'width', 'height'] as const).some((key) => rect[key] !== origin[key])) {
            props.onChange(id, rect);
        }
    };

    const onKey = (event: KeyboardEvent<HTMLDivElement>, box: RedactBox) => {
        const step = event.shiftKey ? 10 : 1;
        const arrows: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
        };
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            props.onDelete(box.id);
        } else if (event.key === 'Escape') {
            props.onSelect(null);
            event.currentTarget.blur();
        } else if (arrows[event.key]) {
            event.preventDefault();
            const [dx, dy] = arrows[event.key];
            const next = event.altKey
                ? { ...box, width: box.width + dx, height: box.height + dy }
                : { ...box, x: box.x + dx, y: box.y + dy };
            props.onChange(box.id, clampToPage(next, page), `key:${box.id}:${event.altKey ? 'size' : 'move'}`);
        }
    };

    const style = (rect: Rect) => ({
        left: rect.x * scale,
        top: rect.y * scale,
        width: rect.width * scale,
        height: rect.height * scale,
    });

    const draft = drag?.handle === 'draw' && drag.rect.width > 0 ? drag.rect : null;
    const pending = candidates.find((c) => c.id === selectedId);

    return (
        <div
            ref={layerRef}
            className={cn('absolute inset-0 select-none', drawing ? 'cursor-crosshair touch-none' : 'touch-pan-y')}
            onPointerDown={(event) => begin(event, null, 'draw', { x: 0, y: 0, width: 0, height: 0 })}
            onPointerMove={move}
            onPointerUp={end}
            onLostPointerCapture={end}
        >
            {boxes.map((box, index) => {
                const rect = drag?.id === box.id ? drag.rect : box;
                const selected = box.id === selectedId;
                return (
                    <div
                        key={box.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Box ${index + 1}${box.text ? `: ${box.text}` : ''}`}
                        aria-pressed={selected}
                        aria-describedby={helpId}
                        className={cn(
                            'absolute cursor-move outline-none',
                            color === 'black' ? 'bg-black/80' : 'bg-white/85 ring-1 ring-gray-400',
                            selected && 'ring-2 ring-primary ring-offset-1',
                            'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                        )}
                        style={style(rect)}
                        onFocus={() => props.onSelect(box.id)}
                        onKeyDown={(event) => onKey(event, box)}
                        onPointerDown={(event) => begin(event, box.id, 'move', box)}
                    >
                        {selected &&
                            CORNERS.map((corner) => (
                                <span
                                    key={corner}
                                    aria-hidden="true"
                                    onPointerDown={(event) => begin(event, box.id, corner, box)}
                                    className={cn(
                                        'absolute size-3 rounded-sm border-2 border-primary bg-surface',
                                        // A larger invisible hit area for fingers.
                                        'before:absolute before:-inset-3 before:content-[""]',
                                        corner === 'nw' && '-left-1.5 -top-1.5 cursor-nwse-resize',
                                        corner === 'ne' && '-right-1.5 -top-1.5 cursor-nesw-resize',
                                        corner === 'sw' && '-bottom-1.5 -left-1.5 cursor-nesw-resize',
                                        corner === 'se' && '-bottom-1.5 -right-1.5 cursor-nwse-resize',
                                    )}
                                />
                            ))}
                    </div>
                );
            })}

            {candidates.map((candidate) => (
                <button
                    key={candidate.id}
                    type="button"
                    aria-label={`Found: ${candidate.text ?? 'text'}. Choose redact or skip`}
                    aria-pressed={candidate.id === selectedId}
                    className={cn(
                        'absolute rounded-[2px] border-2 border-dashed border-amber-600 bg-amber-300/30 outline-none',
                        // A bigger invisible hit area, since a matched word can be tiny.
                        'before:absolute before:-inset-2 pointer-coarse:before:-inset-3',
                        candidate.id === selectedId && 'border-solid',
                        'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                    )}
                    style={style(candidate)}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => props.onSelect(candidate.id)}
                />
            ))}

            {pending && (
                <div
                    className="absolute z-10 flex gap-1 rounded-lg border border-gray-200 bg-surface p-1 shadow-soft"
                    style={{
                        left: Math.max(0, Math.min(pending.x * scale, page.width * scale - 176)),
                        top:
                            (pending.y + pending.height) * scale + 6 > page.height * scale - 52
                                ? pending.y * scale - 56
                                : (pending.y + pending.height) * scale + 6,
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                >
                    <button
                        type="button"
                        className="min-h-11 rounded-full bg-solid px-4 text-sm font-medium text-white hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                        onClick={() => props.onAccept(pending.id)}
                    >
                        Redact
                    </button>
                    <button
                        type="button"
                        className="min-h-11 rounded-full px-4 text-sm font-medium text-ink hover:bg-washi-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                        onClick={() => props.onReject(pending.id)}
                    >
                        Skip
                    </button>
                </div>
            )}

            {draft && (
                <div
                    aria-hidden="true"
                    className={cn('absolute', color === 'black' ? 'bg-black/60' : 'bg-white/70 ring-1 ring-gray-400')}
                    style={style(draft)}
                />
            )}
        </div>
    );
}
