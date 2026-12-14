import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { KeyboardEvent, MouseEvent, RefObject } from 'react';
import { toast } from 'sonner';

export type Point = { x: number; y: number };
type Pen = Point & { down: boolean };

const subscribeNever = () => () => {};
// Touch screens already draw directly, and iOS has no Pointer Lock.
const supportsTrackpadDrawing = () =>
    'requestPointerLock' in HTMLElement.prototype && window.matchMedia('(pointer: fine)').matches;

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

/**
 * Draws without holding the button: the pointer is locked to the canvas, a click
 * puts the pen down or lifts it, and finger movement moves the pen.
 */
export function useTrackpadDrawing(
    canvasRef: RefObject<HTMLCanvasElement | null>,
    drawSegment: (from: Point, to: Point) => void,
    onStrokeEnd: () => void,
) {
    const supported = useSyncExternalStore(subscribeNever, supportsTrackpadDrawing, () => false);
    const [pen, setPen] = useState<Pen | null>(null);
    // Events can arrive faster than renders, so the live pen is a ref.
    const live = useRef<Pen | null>(null);
    const strokeEnd = useRef(onStrokeEnd);

    useEffect(() => {
        strokeEnd.current = onStrokeEnd;
    });

    const move = (next: Pen | null) => {
        live.current = next;
        setPen(next);
    };

    useEffect(() => {
        const handleChange = () => {
            const canvas = canvasRef.current;
            if (canvas && document.pointerLockElement === canvas) {
                live.current = { x: canvas.width / 2, y: canvas.height / 2, down: false };
            } else {
                if (live.current?.down) strokeEnd.current();
                live.current = null;
            }
            setPen(live.current);
        };
        const handleError = () => toast.error('Trackpad mode could not start. Click the button to try again.');
        document.addEventListener('pointerlockchange', handleChange);
        document.addEventListener('pointerlockerror', handleError);
        return () => {
            document.removeEventListener('pointerlockchange', handleChange);
            document.removeEventListener('pointerlockerror', handleError);
        };
    }, [canvasRef]);

    const togglePen = () => {
        const current = live.current;
        if (!current) return;
        if (current.down) onStrokeEnd();
        // A click without movement leaves a dot.
        else drawSegment(current, { x: current.x + 0.1, y: current.y });
        move({ ...current, down: !current.down });
    };

    return {
        supported,
        pen,
        start: () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            // Focus moves off the start button so Space and Enter reach the canvas.
            canvas.focus();
            // Failure also fires pointerlockerror, which tells the user. Safari returns no promise.
            void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
        },
        onMouseMove: (e: MouseEvent<HTMLCanvasElement>) => {
            const current = live.current;
            if (!current) return;
            const canvas = e.currentTarget;
            const scale = canvas.width / canvas.getBoundingClientRect().width;
            const next = {
                x: clamp(current.x + e.movementX * scale, canvas.width),
                y: clamp(current.y + e.movementY * scale, canvas.height),
                down: current.down,
            };
            if (current.down) drawSegment(current, next);
            move(next);
        },
        onMouseDown: (e: MouseEvent<HTMLCanvasElement>) => {
            if (e.button === 0) togglePen();
        },
        onKeyDown: (e: KeyboardEvent<HTMLCanvasElement>) => {
            if (!live.current || (e.key !== ' ' && e.key !== 'Enter')) return;
            e.preventDefault();
            if (e.repeat) return;
            if (e.key === ' ') togglePen();
            else document.exitPointerLock();
        },
    };
}
