'use client';

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { context2d } from '@/lib/canvas-image';
import { cn } from '@/lib/utils';
import { diffusionFrame } from '@/features/extend-photo/lib/diffusion';
import { CANVAS_SHAPES, SKETCH } from '../constants';
import { floodFill } from '../lib/flood-fill';

type Tool = 'pen' | 'fill' | 'eraser';
type ShapeId = (typeof CANVAS_SHAPES)[number]['id'];

const PAPER = '#ffffff';
const COLOURS = [
    ['#1f1f1f', 'Black'],
    ['#7a7a7a', 'Grey'],
    ['#c62828', 'Red'],
    ['#ef6c00', 'Orange'],
    ['#f9c80e', 'Yellow'],
    ['#2e7d32', 'Green'],
    ['#8bc34a', 'Light green'],
    ['#4fa3e0', 'Sky blue'],
    ['#1e4fa3', 'Blue'],
    ['#7b3fa0', 'Purple'],
    ['#795032', 'Brown'],
    ['#f2c4a0', 'Skin tone'],
] as const;
const TOOLS: { value: Tool; label: string }[] = [
    { value: 'pen', label: 'Pen' },
    { value: 'fill', label: 'Fill' },
    { value: 'eraser', label: 'Eraser' },
];
const HISTORY = 20;
const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
const rgb = (hex: string): [number, number, number] =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

interface Props {
    canvasRef: RefObject<HTMLCanvasElement | null>;
    disabled: boolean;
    /** Called when the drawing gains or loses its last mark. */
    onDrawnChange: (drawn: boolean) => void;
}

/** A paper to draw on with pen, fill and eraser, or to start from an opened picture. */
export function SketchPad({ canvasRef, disabled, onDrawnChange }: Props) {
    const [tool, setTool] = useState<Tool>('pen');
    const [colour, setColour] = useState<string>(COLOURS[0][0]);
    const [size, setSize] = useState(8);
    const [shape, setShape] = useState<ShapeId>('square');
    const [size2d, setSize2d] = useState<{ width: number; height: number }>({
        width: CANVAS_SHAPES[0].width,
        height: CANVAS_SHAPES[0].height,
    });
    const history = useRef<ImageData[]>([]);
    const [canUndo, setCanUndo] = useState(false);
    const last = useRef<{ x: number; y: number } | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const choiceName = useId();

    const paper = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        return context2d(canvas);
    }, [canvasRef]);

    const reset = useCallback(
        (width: number, height: number, picture?: ImageBitmap) => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            canvas.width = width;
            canvas.height = height;
            setSize2d({ width, height });
            const ctx = context2d(canvas);
            ctx.fillStyle = PAPER;
            ctx.fillRect(0, 0, width, height);
            if (picture) {
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(picture, 0, 0, width, height);
            }
            history.current = [];
            setCanUndo(false);
            onDrawnChange(Boolean(picture));
        },
        [canvasRef, onDrawnChange],
    );

    useEffect(() => {
        reset(CANVAS_SHAPES[0].width, CANVAS_SHAPES[0].height);
    }, [reset]);

    const remember = () => {
        const ctx = paper();
        const canvas = canvasRef.current;
        if (!ctx || !canvas) return;
        history.current = [...history.current.slice(1 - HISTORY), ctx.getImageData(0, 0, canvas.width, canvas.height)];
        setCanUndo(true);
        onDrawnChange(true);
    };

    const undo = useCallback(() => {
        const snapshot = history.current.pop();
        if (!snapshot) return;
        paper()?.putImageData(snapshot, 0, 0);
        setCanUndo(history.current.length > 0);
    }, [paper]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
                const target = event.target as HTMLElement | null;
                if (target?.closest('input, textarea')) return;
                event.preventDefault();
                undo();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [undo]);

    const point = (event: PointerEvent<HTMLCanvasElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        return {
            x: ((event.clientX - rect.left) / rect.width) * event.currentTarget.width,
            y: ((event.clientY - rect.top) / rect.height) * event.currentTarget.height,
        };
    };

    const strokeTo = (to: { x: number; y: number }) => {
        const ctx = paper();
        const from = last.current ?? to;
        if (!ctx) return;
        ctx.strokeStyle = tool === 'eraser' ? PAPER : colour;
        ctx.lineWidth = tool === 'eraser' ? size * 2.5 : size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        last.current = to;
    };

    const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
        if (disabled || event.button !== 0) return;
        remember();
        const at = point(event);
        if (tool === 'fill') {
            const canvas = event.currentTarget;
            const ctx = context2d(canvas);
            const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
            floodFill(image.data, canvas.width, canvas.height, Math.floor(at.x), Math.floor(at.y), rgb(colour));
            ctx.putImageData(image, 0, 0);
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        last.current = null;
        strokeTo(at);
    };

    const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const events = event.nativeEvent.getCoalescedEvents?.() ?? [event.nativeEvent];
        const rect = event.currentTarget.getBoundingClientRect();
        for (const e of events) {
            strokeTo({
                x: ((e.clientX - rect.left) / rect.width) * event.currentTarget.width,
                y: ((e.clientY - rect.top) / rect.height) * event.currentTarget.height,
            });
        }
    };

    const chooseShape = (id: ShapeId) => {
        if (id === shape) return;
        if (canUndo && !window.confirm('Start a new drawing in this shape? The current drawing will be cleared.'))
            return;
        const next = CANVAS_SHAPES.find((s) => s.id === id) ?? CANVAS_SHAPES[0];
        setShape(id);
        reset(next.width, next.height);
    };

    const openPicture = useCallback(
        async (files: File[]) => {
            const file = files.find(isImage);
            if (!file) {
                toast.error('Choose an image: PNG, JPEG, WebP, AVIF, GIF or BMP.');
                return;
            }
            try {
                const bitmap = await createImageBitmap(file);
                const frame = diffusionFrame(bitmap.width, bitmap.height, SKETCH.longSide);
                reset(frame.width, frame.height, bitmap);
                bitmap.close();
            } catch {
                toast.error('This file could not be opened as an image.');
            }
        },
        [reset],
    );
    useWindowDrop((files) => void openPicture(files), !disabled);

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-5" role="toolbar" aria-label="Drawing tools">
                <fieldset disabled={disabled}>
                    <Choices
                        legend="Tool"
                        name={`${choiceName}-tool`}
                        value={tool}
                        options={TOOLS}
                        onChange={setTool}
                    />
                </fieldset>
                <button
                    type="button"
                    className="link-action disabled:cursor-default disabled:opacity-40"
                    onClick={undo}
                    disabled={disabled || !canUndo}
                >
                    Undo
                </button>
                <button
                    type="button"
                    className="link-action disabled:cursor-default disabled:opacity-40"
                    disabled={disabled}
                    onClick={() => {
                        if (canUndo && !window.confirm('Clear the drawing?')) return;
                        reset(size2d.width, size2d.height);
                    }}
                >
                    Clear
                </button>
                <button
                    type="button"
                    className="link-action disabled:cursor-default disabled:opacity-40"
                    disabled={disabled}
                    onClick={() => fileInput.current?.click()}
                >
                    Start from a picture
                </button>
                <input
                    ref={fileInput}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden
                    onChange={(event) => {
                        void openPicture([...(event.target.files ?? [])]);
                        event.target.value = '';
                    }}
                />
            </div>

            <div className="paper-grid grid place-items-center p-3">
                <canvas
                    ref={canvasRef}
                    aria-label="Drawing paper. Draw with a mouse, finger or pen."
                    role="img"
                    className={cn(
                        'w-full touch-none bg-white shadow-[0_10px_28px_var(--color-shade)] select-none',
                        tool === 'fill' ? 'cursor-cell' : 'cursor-crosshair',
                        disabled && 'pointer-events-none opacity-70',
                    )}
                    style={{
                        aspectRatio: `${size2d.width} / ${size2d.height}`,
                        maxWidth: `calc(65vh * ${size2d.width / size2d.height})`,
                    }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onLostPointerCapture={() => {
                        last.current = null;
                    }}
                />
            </div>

            <fieldset className="flex flex-wrap items-center" disabled={disabled || tool === 'eraser'}>
                <legend className="sr-only">Colour</legend>
                {COLOURS.map(([value, label]) => (
                    <label
                        key={value}
                        title={label}
                        className="grid size-11 cursor-pointer place-items-center rounded-full has-checked:ring-2 has-checked:ring-ink has-checked:ring-inset has-focus-visible:ring-2 has-focus-visible:ring-primary has-disabled:opacity-40"
                    >
                        <input
                            type="radio"
                            name={`${choiceName}-colour`}
                            className="sr-only"
                            aria-label={label}
                            checked={colour === value}
                            onChange={() => setColour(value)}
                        />
                        <span className="size-7 rounded-full border border-ink/25" style={{ background: value }} />
                    </label>
                ))}
                <label className="flex min-h-11 cursor-pointer items-center gap-2 pl-2 text-ink has-disabled:opacity-40">
                    <input
                        type="color"
                        value={colour}
                        onChange={(event) => setColour(event.target.value)}
                        className="size-8 cursor-pointer border-0 bg-transparent p-0"
                        aria-label="Any colour"
                    />
                    Any colour
                </label>
            </fieldset>

            <div className="flex flex-wrap items-center gap-x-6">
                <div className="flex min-w-48 flex-1 items-center gap-3">
                    <span id="sketch-size" className="text-ink">
                        Size
                    </span>
                    <Slider
                        aria-labelledby="sketch-size"
                        className="max-w-60 py-3"
                        min={2}
                        max={48}
                        step={1}
                        value={[size]}
                        disabled={disabled || tool === 'fill'}
                        onValueChange={([value]) => setSize(value)}
                    />
                    <span className="font-mono text-[0.9375rem] text-gray-600 tabular-nums">{size} px</span>
                </div>
                <fieldset disabled={disabled}>
                    <Choices
                        legend="Paper shape"
                        name={`${choiceName}-shape`}
                        value={shape}
                        options={CANVAS_SHAPES.map(({ id, label }) => ({ value: id, label }))}
                        onChange={chooseShape}
                    />
                </fieldset>
            </div>
        </div>
    );
}
