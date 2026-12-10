'use client';

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type Dispatch,
    type KeyboardEvent,
    type PointerEvent,
    type SetStateAction,
} from 'react';
import { MAX_OVERLAY_SIDE, MAX_ZOOM } from '../constants';
import type { Point, Stroke } from '../types';
import type { OpenImage } from '../hooks/use-object-eraser';
import { drawStrokes } from '../lib/draw';

const PAINT_COLOR = '#e5484d';
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export type Tool = 'brush' | 'rectangle' | 'lasso' | 'move';

const rectangle = (a: Point, b: Point): Point[] => [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];

/** An outline too small to be meant: a click rather than a drag. */
const isEmptyShape = ({ closed, points }: Stroke) =>
    Boolean(closed) &&
    (points.length < 3 ||
        Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x)) < 1 ||
        Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y)) < 1);

/** Which part of the picture is shown: the zoom over "fit", and the picture point at the centre. */
export interface View {
    zoom: number;
    x: number;
    y: number;
}

export const fitView = (image: { width: number; height: number }): View => ({
    zoom: 1,
    x: image.width / 2,
    y: image.height / 2,
});

interface MaskEditorProps {
    image: OpenImage;
    strokes: Stroke[];
    /** Brush diameter in screen pixels, so zooming in paints finer detail. */
    brush: number;
    tool: Tool;
    /** New marks take away from the selection. Holding Alt does the same for one mark. */
    subtract: boolean;
    view: View;
    onView: Dispatch<SetStateAction<View>>;
    onStroke: (stroke: Stroke) => void;
    onBrush: (step: number) => void;
    disabled: boolean;
}

/** The picture with the selection over it: brush, rectangle, lasso, pan, zoom and a keyboard cursor. */
export function MaskEditor({
    image,
    strokes,
    brush,
    tool,
    subtract,
    view,
    onView,
    onStroke,
    onBrush,
    disabled,
}: MaskEditorProps) {
    const frame = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const overlay = useRef<HTMLCanvasElement>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    /** Where the brush ring is drawn, in frame pixels. */
    const [cursor, setCursor] = useState<Point | null>(null);
    const pointers = useRef(new Map<number, Point>());
    const drawing = useRef<Stroke | null>(null);
    const panning = useRef(false);
    const spaceHeld = useRef(false);

    const overlayScale = Math.min(1, MAX_OVERLAY_SIDE / Math.max(image.width, image.height));
    const fit = size.width ? Math.min(size.width / image.width, size.height / image.height) : 0;
    const scale = fit * view.zoom;
    const left = size.width / 2 - view.x * scale;
    const top = size.height / 2 - view.y * scale;

    useEffect(() => {
        const node = frame.current;
        if (!node) return;
        const observer = new ResizeObserver(() => setSize({ width: node.clientWidth, height: node.clientHeight }));
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    // The working canvas belongs to the hook; it is shown by placing it under the overlay.
    useEffect(() => {
        const { canvas } = image;
        stage.current?.prepend(canvas);
        return () => canvas.remove();
    }, [image]);

    const paintContext = useCallback(() => {
        const context = overlay.current?.getContext('2d');
        if (context) context.fillStyle = context.strokeStyle = PAINT_COLOR;
        return context;
    }, []);

    useEffect(() => {
        const context = paintContext();
        if (!context) return;
        context.clearRect(0, 0, context.canvas.width, context.canvas.height);
        drawStrokes(context, strokes, overlayScale);
    }, [strokes, overlayScale, paintContext]);

    /**
     * Zooms around a frame point, so what is under the pointer stays there. Both this and `pan` start from the
     * latest view: two fingers report several moves between renders, and each has to add to the one before.
     */
    const zoomAt = useCallback(
        (factor: number, at: Point, moved: Point = { x: 0, y: 0 }) =>
            onView((current) => {
                const zoom = clamp(current.zoom * factor, 1, MAX_ZOOM);
                if (zoom === 1) return fitView(image);
                const from = fit * current.zoom;
                const to = fit * zoom;
                const x = current.x + (at.x - size.width / 2) / from;
                const y = current.y + (at.y - size.height / 2) / from;
                return {
                    zoom,
                    x: clamp(x + (size.width / 2 - at.x - moved.x) / to, 0, image.width),
                    y: clamp(y + (size.height / 2 - at.y - moved.y) / to, 0, image.height),
                };
            }),
        [fit, size, image, onView],
    );

    const pan = useCallback(
        (dx: number, dy: number) =>
            onView((current) => ({
                zoom: current.zoom,
                x: clamp(current.x - dx / (fit * current.zoom), 0, image.width),
                y: clamp(current.y - dy / (fit * current.zoom), 0, image.height),
            })),
        [fit, image, onView],
    );

    const local = useCallback((event: { clientX: number; clientY: number }): Point => {
        const rect = frame.current!.getBoundingClientRect();
        return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }, []);
    const toImage = (at: Point): Point => ({ x: (at.x - left) / scale, y: (at.y - top) / scale });

    // Wheel must not be passive, or the page scrolls along with the picture.
    useEffect(() => {
        const node = frame.current;
        if (!node) return;
        const onWheel = (event: WheelEvent) => {
            const zooming = event.ctrlKey || event.metaKey;
            if (!zooming && view.zoom === 1) return;
            event.preventDefault();
            if (zooming) zoomAt(Math.exp(-event.deltaY / 200), local(event));
            else pan(-event.deltaX, -event.deltaY);
        };
        node.addEventListener('wheel', onWheel, { passive: false });
        return () => node.removeEventListener('wheel', onWheel);
    }, [view.zoom, zoomAt, pan, local]);

    const redraw = (extra: Stroke[] = []) => {
        const context = paintContext();
        if (!context) return;
        context.clearRect(0, 0, context.canvas.width, context.canvas.height);
        drawStrokes(context, [...strokes, ...extra], overlayScale);
    };
    /** A brush line only needs its newest piece; an outline changes shape, so everything is drawn again. */
    const preview = (stroke: Stroke) => {
        if (stroke.closed) return redraw([stroke]);
        const context = paintContext();
        if (context) drawStrokes(context, [{ ...stroke, points: stroke.points.slice(-2) }], overlayScale);
    };

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button > 1) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, local(event));
        if (pointers.current.size > 1) {
            // A second finger means pinching, so the dot the first one started is dropped.
            drawing.current = null;
            panning.current = false;
            redraw();
            return;
        }
        if (tool === 'move' || event.button === 1 || spaceHeld.current) {
            panning.current = true;
            return;
        }
        if (disabled || !scale) return;
        const outline = tool !== 'brush';
        drawing.current = {
            points: [toImage(local(event))],
            radius: outline ? 0 : brush / 2 / scale,
            closed: outline,
            subtract: subtract || event.altKey,
        };
        preview(drawing.current);
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const at = local(event);
        setCursor(at);
        const previous = pointers.current.get(event.pointerId);
        if (!previous) return;
        const others = [...pointers.current].filter(([id]) => id !== event.pointerId).map(([, p]) => p);
        pointers.current.set(event.pointerId, at);
        if (others.length > 0) {
            const [other] = others;
            const spread = (a: Point) => Math.hypot(a.x - other.x, a.y - other.y) || 1;
            const middle = { x: (previous.x + other.x) / 2, y: (previous.y + other.y) / 2 };
            zoomAt(spread(at) / spread(previous), middle, {
                x: (at.x - previous.x) / 2,
                y: (at.y - previous.y) / 2,
            });
        } else if (panning.current) {
            pan(at.x - previous.x, at.y - previous.y);
        } else if (drawing.current) {
            const stroke = drawing.current;
            if (tool === 'rectangle') stroke.points = rectangle(stroke.points[0], toImage(at));
            else stroke.points.push(toImage(at));
            preview(stroke);
        }
    };

    const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        pointers.current.delete(event.pointerId);
        if (pointers.current.size > 0) return;
        if (drawing.current && !isEmptyShape(drawing.current)) onStroke(drawing.current);
        else if (drawing.current) redraw();
        drawing.current = null;
        panning.current = false;
        if (event.pointerType !== 'mouse') setCursor(null);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const step = event.altKey ? 4 : 20;
        const arrows: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
        };
        const centre = { x: size.width / 2, y: size.height / 2 };
        const at = cursor ?? centre;
        if (event.key in arrows) {
            const [dx, dy] = arrows[event.key];
            if (event.shiftKey) pan(-dx * 3, -dy * 3);
            else setCursor({ x: clamp(at.x + dx, 0, size.width), y: clamp(at.y + dy, 0, size.height) });
        } else if (event.key === 'Enter' && !disabled && scale) {
            setCursor(at);
            onStroke({ points: [toImage(at)], radius: brush / 2 / scale, subtract });
        } else if (event.key === '+' || event.key === '=') zoomAt(1.5, at);
        else if (event.key === '-') zoomAt(1 / 1.5, at);
        else if (event.key === '0') onView(fitView(image));
        else if (event.key === '[') onBrush(-4);
        else if (event.key === ']') onBrush(4);
        else if (event.key === ' ') spaceHeld.current = true;
        else return;
        event.preventDefault();
    };

    return (
        <div
            ref={frame}
            tabIndex={0}
            role="application"
            aria-label="Mark what to erase. Arrow keys move the brush, Enter paints, plus and minus zoom, Shift with arrows moves the picture."
            className={`relative h-[min(62vh,640px)] min-h-72 w-full touch-none select-none overflow-hidden rounded-lg bg-washi-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                tool === 'move' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
            }`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onPointerLeave={() => setCursor(null)}
            onKeyDown={onKeyDown}
            onKeyUp={(event) => {
                if (event.key === ' ') spaceHeld.current = false;
            }}
            onBlur={() => {
                spaceHeld.current = false;
                setCursor(null);
            }}
        >
            <div
                ref={stage}
                className="absolute"
                style={{ left, top, width: image.width * scale, height: image.height * scale }}
            >
                <canvas
                    ref={overlay}
                    width={Math.round(image.width * overlayScale)}
                    height={Math.round(image.height * overlayScale)}
                    className="pointer-events-none absolute inset-0 z-10 size-full opacity-60"
                    aria-hidden
                />
            </div>
            {cursor && tool === 'brush' && !disabled && (
                <span
                    aria-hidden
                    className="pointer-events-none absolute z-20 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
                    style={{ width: brush, height: brush, left: cursor.x - brush / 2, top: cursor.y - brush / 2 }}
                />
            )}
        </div>
    );
}
