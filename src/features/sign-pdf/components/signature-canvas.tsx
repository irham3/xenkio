import React, { useRef, useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { COLORS } from '../constants';
import { useTrackpadDrawing, type Point } from '../hooks/use-trackpad-drawing';
import { cropToInk, type SignatureImage } from '../lib/signature-image';
import { cn } from '@/lib/utils';
import {
    Eraser,
    Check,
    PenNib,
    Trash,
    ArrowCounterClockwise,
    ArrowClockwise,
    Palette,
    CursorClick,
} from '@phosphor-icons/react/dist/ssr';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;
const BRUSH_WIDTH = 5;
const ERASER_WIDTH = 28;
const MAX_HISTORY = 30;

export function SignatureCanvas({
    onSave,
    color = COLORS.black,
    initialImage,
}: {
    onSave: (image: SignatureImage) => void;
    color?: string;
    initialImage?: string;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const stroke = useRef<{ pointerId: number; x: number; y: number } | null>(null);
    const [drawMode, setDrawMode] = useState<'brush' | 'eraser'>('brush');
    // Snapshots for undo/redo. Step -1 is the blank canvas.
    const history = useRef<ImageData[]>([]);
    // `floor` is the oldest step undo can reach.
    const [{ step, length, floor }, setPosition] = useState({ step: -1, length: 0, floor: initialImage ? 0 : -1 });

    const getContext = () => canvasRef.current?.getContext('2d', { willReadFrequently: true }) ?? null;

    const saveState = (from: number) => {
        const ctx = getContext();
        if (!ctx) return;
        const next = [...history.current.slice(0, from + 1), ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)];
        const trimmed = next.length > MAX_HISTORY;
        history.current = next.slice(-MAX_HISTORY);
        const size = history.current.length;
        setPosition((current) => ({ step: size - 1, length: size, floor: trimmed ? 0 : current.floor }));
    };

    useEffect(() => {
        if (!initialImage) return;
        let cancelled = false;
        const img = new Image();
        img.onload = () => {
            const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
            if (cancelled || !ctx) return;
            const scale = Math.min(1, CANVAS_WIDTH / img.width, CANVAS_HEIGHT / img.height);
            const width = img.width * scale;
            const height = img.height * scale;
            ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.drawImage(img, (CANVAS_WIDTH - width) / 2, (CANVAS_HEIGHT - height) / 2, width, height);
            history.current = [ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)];
            setPosition({ step: 0, length: 1, floor: 0 });
        };
        img.src = initialImage;
        return () => {
            cancelled = true;
        };
    }, [initialImage]);

    const goTo = (target: number) => {
        const ctx = getContext();
        if (!ctx) return;
        if (target < 0) ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        else ctx.putImageData(history.current[target], 0, 0);
        setPosition({ step: target, length, floor });
    };

    const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (CANVAS_WIDTH / rect.width),
            y: (e.clientY - rect.top) * (CANVAS_HEIGHT / rect.height),
        };
    };

    const drawSegment = (from: Point, to: Point) => {
        const ctx = getContext();
        if (!ctx) return;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = drawMode === 'eraser' ? ERASER_WIDTH : BRUSH_WIDTH;
        ctx.strokeStyle = color;
        ctx.globalCompositeOperation = drawMode === 'eraser' ? 'destination-out' : 'source-over';
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
    };

    const trackpad = useTrackpadDrawing(canvasRef, drawSegment, () => saveState(step));

    const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
        // A locked pointer belongs to trackpad mode and cannot be captured.
        if (e.button !== 0 || stroke.current || trackpad.pen) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const point = getCoordinates(e);
        stroke.current = { pointerId: e.pointerId, ...point };
        // A tap leaves a dot.
        drawSegment(point, { x: point.x + 0.1, y: point.y });
    };

    const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (stroke.current?.pointerId !== e.pointerId) return;
        const point = getCoordinates(e);
        drawSegment(stroke.current, point);
        stroke.current = { pointerId: e.pointerId, ...point };
    };

    const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (stroke.current?.pointerId !== e.pointerId) return;
        stroke.current = null;
        saveState(step);
    };

    const clearCanvas = () => {
        const ctx = getContext();
        if (!ctx) return;
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        saveState(step);
    };

    const applyColorToAll = () => {
        const ctx = getContext();
        if (!ctx) return;
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.globalCompositeOperation = 'source-over';
        saveState(step);
    };

    const handleSave = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const image = cropToInk(canvas);
        if (image) onSave(image);
        else toast.error('The signature is empty. Draw something first.');
    };

    const toolClass = (active: boolean) =>
        cn('size-11', active && 'border-ink bg-solid text-white hover:bg-solid-hover hover:text-white');

    return (
        <div className="space-y-4">
            <div className="relative w-full rounded-xl border border-gray-300 bg-surface overflow-hidden select-none">
                {/* Checkerboard background */}
                <div
                    className="absolute inset-0 opacity-[0.03] pointer-events-none"
                    style={{
                        backgroundImage:
                            'conic-gradient(#000 0.25turn, #fff 0.25turn 0.5turn, #000 0.5turn 0.75turn, #fff 0.75turn)',
                        backgroundSize: '16px 16px',
                    }}
                />

                <canvas
                    ref={canvasRef}
                    width={CANVAS_WIDTH}
                    height={CANVAS_HEIGHT}
                    aria-label="Signature drawing area. To sign with a keyboard, use the Type tab."
                    tabIndex={-1}
                    className={cn(
                        'block w-full aspect-[2/1] relative z-10 touch-none',
                        drawMode === 'brush' ? 'cursor-crosshair' : 'cursor-cell',
                    )}
                    onPointerDown={startDrawing}
                    onPointerMove={draw}
                    onPointerUp={stopDrawing}
                    onPointerCancel={stopDrawing}
                    onMouseMove={trackpad.onMouseMove}
                    onMouseDown={trackpad.onMouseDown}
                    onKeyDown={trackpad.onKeyDown}
                />

                {trackpad.pen && (
                    <span
                        aria-hidden
                        className={cn(
                            'pointer-events-none absolute z-20 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink',
                            trackpad.pen.down && 'bg-ink',
                        )}
                        style={{
                            left: `${(trackpad.pen.x / CANVAS_WIDTH) * 100}%`,
                            top: `${(trackpad.pen.y / CANVAS_HEIGHT) * 100}%`,
                        }}
                    />
                )}
            </div>

            {trackpad.supported && (
                <div className="flex flex-col items-center gap-2">
                    <Button type="button" variant="outline" onClick={trackpad.start} disabled={!!trackpad.pen}>
                        <CursorClick className="w-4 h-4 mr-2" weight="bold" />
                        Draw with trackpad
                    </Button>
                    <p role="status" className="text-center text-[0.9375rem] text-gray-600">
                        {trackpad.pen
                            ? `Pen ${trackpad.pen.down ? 'down' : 'up'}. Click to ${trackpad.pen.down ? 'lift' : 'draw'}, press Enter to finish.`
                            : 'Draw without holding the button down.'}
                    </p>
                </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setDrawMode('brush')}
                    aria-pressed={drawMode === 'brush'}
                    aria-label="Brush"
                    title="Brush"
                    className={toolClass(drawMode === 'brush')}
                >
                    <PenNib weight="bold" className="w-4 h-4" />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setDrawMode('eraser')}
                    aria-pressed={drawMode === 'eraser'}
                    aria-label="Eraser"
                    title="Eraser"
                    className={toolClass(drawMode === 'eraser')}
                >
                    <Eraser weight="bold" className="w-4 h-4" />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={applyColorToAll}
                    disabled={step < 0}
                    aria-label="Tint all with the selected color"
                    title="Tint all"
                    className={toolClass(false)}
                >
                    <Palette className="w-4 h-4" weight="bold" />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => goTo(step - 1)}
                    disabled={step <= floor}
                    aria-label="Undo"
                    title="Undo"
                    className={toolClass(false)}
                >
                    <ArrowCounterClockwise className="w-4 h-4" weight="bold" />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => goTo(step + 1)}
                    disabled={step >= length - 1}
                    aria-label="Redo"
                    title="Redo"
                    className={toolClass(false)}
                >
                    <ArrowClockwise className="w-4 h-4" weight="bold" />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={clearCanvas}
                    disabled={step < 0}
                    aria-label="Clear all"
                    title="Clear all"
                    className={toolClass(false)}
                >
                    <Trash className="w-4 h-4" weight="bold" />
                </Button>
            </div>

            <Button
                type="button"
                variant="outline"
                onClick={handleSave}
                disabled={step < 0}
                className="h-11 w-full text-base"
            >
                <Check className="w-4 h-4 mr-2" weight="bold" />
                Apply signature
            </Button>
        </div>
    );
}
