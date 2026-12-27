import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 8;
/** Room kept around the picture when it is fitted, in pixels. */
const MARGIN = 48;

export interface Spot {
    x: number;
    y: number;
}

interface Options {
    frameRef: RefObject<HTMLDivElement | null>;
    canvasRef: RefObject<HTMLCanvasElement | null>;
    size: { width: number; height: number } | null;
    /** Spots are in canvas pixels. */
    onStart: (spot: Spot) => void;
    onMove: (spot: Spot, pressed: boolean) => void;
    onEnd: () => void;
    /** A second finger turned the first one's stroke into a pinch. */
    onAbort: () => void;
}

const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

/** Zoom, pan and pointer positions of the editing canvas, for mouse, pen and two fingers. */
export function useCanvasView({ frameRef, canvasRef, size, onStart, onMove, onEnd, onAbort }: Options) {
    const [zoom, setZoom] = useState(1);
    const [cursor, setCursor] = useState<Spot | null>(null);
    const [spaceHeld, setSpaceHeld] = useState(false);
    /** The place in the picture that has to stay under the pointer while the zoom changes. */
    const anchor = useRef<{ u: number; v: number; clientX: number; clientY: number } | null>(null);
    const pointers = useRef(new Map<number, Spot>());
    const panning = useRef(false);

    const fit = useCallback(() => {
        const frame = frameRef.current;
        if (!frame || !size) return;
        anchor.current = null;
        const scale = Math.min(
            (frame.clientWidth - MARGIN) / size.width,
            (frame.clientHeight - MARGIN) / size.height,
            Math.max(1, Math.min(480 / size.width, 480 / size.height)),
        );
        setZoom(clampZoom(scale));
    }, [frameRef, size]);

    useLayoutEffect(fit, [fit]);

    // Turning a phone or resizing the window leaves the old zoom too large or too small.
    useEffect(() => {
        window.addEventListener('resize', fit);
        return () => window.removeEventListener('resize', fit);
    }, [fit]);

    const zoomBy = useCallback(
        (factor: number, clientX?: number, clientY?: number) => {
            const frame = frameRef.current?.getBoundingClientRect();
            const canvas = canvasRef.current?.getBoundingClientRect();
            if (!frame || !canvas) return;
            const x = clientX ?? frame.left + frame.width / 2;
            const y = clientY ?? frame.top + frame.height / 2;
            anchor.current = {
                u: (x - canvas.left) / canvas.width,
                v: (y - canvas.top) / canvas.height,
                clientX: x,
                clientY: y,
            };
            setZoom((current) => clampZoom(current * factor));
        },
        [frameRef, canvasRef],
    );

    useLayoutEffect(() => {
        const frame = frameRef.current;
        const canvas = canvasRef.current?.getBoundingClientRect();
        if (!frame || !canvas || !anchor.current) return;
        const { u, v, clientX, clientY } = anchor.current;
        frame.scrollLeft += canvas.left + u * canvas.width - clientX;
        frame.scrollTop += canvas.top + v * canvas.height - clientY;
        anchor.current = null;
    }, [zoom, frameRef, canvasRef]);

    // Ctrl or Cmd with the wheel, and a trackpad pinch, must not zoom the page.
    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return;
        const onWheel = (event: WheelEvent) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            zoomBy(Math.exp(-event.deltaY / 200), event.clientX, event.clientY);
        };
        frame.addEventListener('wheel', onWheel, { passive: false });
        return () => frame.removeEventListener('wheel', onWheel);
    }, [frameRef, zoomBy]);

    useEffect(() => {
        const isTyping = (target: EventTarget | null) =>
            target instanceof HTMLElement && target.closest('button, input, select, textarea, [role="slider"]');
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== ' ' || isTyping(event.target)) return;
            event.preventDefault();
            setSpaceHeld(event.type === 'keydown');
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener('keyup', onKey);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('keyup', onKey);
        };
    }, []);

    const spotAt = (event: PointerEvent): Spot => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const box = canvas.getBoundingClientRect();
        return {
            x: (event.clientX - box.left) * (canvas.width / box.width),
            y: (event.clientY - box.top) * (canvas.height / box.height),
        };
    };

    const onPointerDown = (event: PointerEvent<HTMLElement>) => {
        if (event.button > 1) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (pointers.current.size > 1) {
            onAbort();
            panning.current = false;
        } else if (event.button === 1 || spaceHeld) {
            event.preventDefault();
            panning.current = true;
        } else {
            onStart(spotAt(event));
        }
    };

    const onPointerMove = (event: PointerEvent<HTMLElement>) => {
        const here = { x: event.clientX, y: event.clientY };
        setCursor(event.pointerType === 'touch' ? null : here);
        const before = pointers.current.get(event.pointerId);
        if (!before) return onMove(spotAt(event), false);
        const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
        pointers.current.set(event.pointerId, here);
        const frame = frameRef.current;
        if (other && frame) {
            const spread = (spot: Spot) => Math.hypot(spot.x - other.x, spot.y - other.y) || 1;
            frame.scrollLeft -= (here.x - before.x) / 2;
            frame.scrollTop -= (here.y - before.y) / 2;
            zoomBy(spread(here) / spread(before), (here.x + other.x) / 2, (here.y + other.y) / 2);
        } else if (panning.current && frame) {
            frame.scrollLeft -= here.x - before.x;
            frame.scrollTop -= here.y - before.y;
        } else {
            onMove(spotAt(event), true);
        }
    };

    const onPointerEnd = (event: PointerEvent<HTMLElement>) => {
        pointers.current.delete(event.pointerId);
        if (pointers.current.size > 0) return;
        if (!panning.current) onEnd();
        panning.current = false;
    };

    return {
        zoom,
        fit,
        zoomBy,
        cursor,
        spaceHeld,
        pointerHandlers: {
            onPointerDown,
            onPointerMove,
            onPointerUp: onPointerEnd,
            onPointerCancel: onPointerEnd,
            onPointerLeave: () => setCursor(null),
        },
    };
}
