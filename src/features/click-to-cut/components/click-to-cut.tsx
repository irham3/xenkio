'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowCounterClockwise, DownloadSimple, Trash } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { save } from '@/lib/batch-download';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { handOff } from '@/lib/file-handoff';
import { cn } from '@/lib/utils';
import { refine, type Box, type Point } from '../lib/mask';
import { CUT_MODELS, CUT_MODEL_IDS, type CutModelId } from '../lib/models';
import { ClickToCutScene } from './click-to-cut-scene';
import type { SamRequest, SamResponse } from '../lib/sam.worker';

/** Larger photos are reduced; the model itself looks at 1024 px. */
const MAX_SIDE = 2048;
type Mode = 'keep' | 'drop' | 'box';
const MODES: { value: Mode; label: string }[] = [
    { value: 'keep', label: 'Add' },
    { value: 'drop', label: 'Remove' },
    { value: 'box', label: 'Box' },
];
const ARROWS: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};

interface Photo {
    file: File;
    canvas: HTMLCanvasElement;
}

function canvasOf(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

const contextOf = (canvas: HTMLCanvasElement) => {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot draw the photo.');
    return context;
};

async function readPhoto(file: File): Promise<Photo> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = canvasOf(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
    contextOf(canvas).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return { file, canvas };
}

export function ClickToCut() {
    const router = useRouter();
    const [model, setModel] = useState<CutModelId>('light');
    const [photo, setPhoto] = useState<Photo | null>(null);
    const [ready, setReady] = useState(false);
    const [points, setPoints] = useState<Point[]>([]);
    const [box, setBox] = useState<Box | null>(null);
    const [mask, setMask] = useState<Uint8Array | null>(null);
    const [mode, setMode] = useState<Mode>('keep');
    const [grow, setGrow] = useState(0);
    const [soften, setSoften] = useState(1);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [timing, setTiming] = useState<{ encode?: number; decode?: number }>({});
    const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
    const worker = useRef<Worker | null>(null);
    const latest = useRef(0);
    const drag = useRef<{ x: number; y: number } | null>(null);
    const view = useRef<HTMLCanvasElement>(null);

    const saved = useDownloaded(CUT_MODELS[model].downloadId);
    const alpha = useMemo(
        () => (mask && photo ? refine(mask, photo.canvas.width, photo.canvas.height, grow, soften) : null),
        [mask, photo, grow, soften],
    );

    const clear = () => {
        latest.current++;
        setPoints([]);
        setBox(null);
        setMask(null);
    };

    const send = useCallback((request: SamRequest, transfer: Transferable[] = []) => {
        if (!worker.current) {
            worker.current = new Worker(new URL('../lib/sam.worker.ts', import.meta.url), { type: 'module' });
            worker.current.onerror = () => {
                worker.current?.terminate();
                worker.current = null;
                setError('The model stopped. Reload the page, or try the light model.');
                setBusy(null);
            };
            worker.current.onmessage = ({ data }: MessageEvent<SamResponse>) => {
                if (data.id !== latest.current) return;
                setBusy(null);
                if (data.type === 'error') return setError(`The photo could not be processed: ${data.error}`);
                if (data.type === 'encoded') {
                    setReady(true);
                    setTiming({ encode: data.ms });
                } else {
                    setMask(data.mask);
                    setTiming((current) => ({ ...current, decode: data.ms }));
                }
            };
        }
        worker.current.postMessage(request, transfer);
    }, []);

    useEffect(() => () => worker.current?.terminate(), []);

    // Looking at a new photo, or with another model, is the slow step and happens once
    useEffect(() => {
        if (!photo || !saved) return;
        let stale = false;
        void detectDevice().then(({ f16 }) => {
            if (stale) return;
            const { width, height } = photo.canvas;
            const image = contextOf(photo.canvas).getImageData(0, 0, width, height);
            setReady(false);
            setError(null);
            setBusy('Looking at the photo…');
            send({ id: ++latest.current, type: 'encode', model, device: f16 ? 'webgpu' : 'wasm', image }, [
                image.data.buffer,
            ]);
        });
        return () => {
            stale = true;
        };
    }, [photo, model, saved, send]);

    const select = (nextPoints: Point[], nextBox: Box | null) => {
        setPoints(nextPoints);
        setBox(nextBox);
        if (!nextBox && !nextPoints.some((point) => point.keep)) {
            latest.current++;
            setMask(null);
            setBusy(null);
            return;
        }
        setError(null);
        send({ id: ++latest.current, type: 'decode', points: nextPoints, box: nextBox });
    };

    const open = async (file: File) => {
        setError(null);
        try {
            const opened = await readPhoto(file);
            clear();
            setReady(false);
            setCursor(null);
            setPhoto(opened);
        } catch {
            setError(`${file.name} could not be read as a photo.`);
        }
    };

    const dropzone = useDropzone({
        onDrop: (files: File[]) => files[0] && void open(files[0]),
        accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.avif'] },
        multiple: false,
    });

    // The photo, the selection tinted over it, and the marks
    useEffect(() => {
        const canvas = view.current;
        if (!canvas || !photo) return;
        const { width, height } = photo.canvas;
        canvas.width = width;
        canvas.height = height;
        const context = contextOf(canvas);
        context.drawImage(photo.canvas, 0, 0);
        const unit = Math.max(width, height) / 100;
        if (alpha) {
            const tint = canvasOf(width, height);
            const pixels = new ImageData(width, height);
            alpha.forEach((value, i) => pixels.data.set([37, 99, 235, value * 0.55], i * 4));
            contextOf(tint).putImageData(pixels, 0, 0);
            context.drawImage(tint, 0, 0);
        }
        context.lineWidth = unit * 0.4;
        context.strokeStyle = '#ffffff';
        for (const point of points) {
            context.beginPath();
            context.arc(point.x, point.y, unit, 0, Math.PI * 2);
            context.fillStyle = point.keep ? '#16a34a' : '#dc2626';
            context.fill();
            context.stroke();
        }
        if (box) context.strokeRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
        if (cursor) context.strokeRect(cursor.x - unit, cursor.y - unit, unit * 2, unit * 2);
    }, [photo, alpha, points, box, cursor]);

    const at = (event: React.PointerEvent<HTMLCanvasElement>) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const { width, height } = event.currentTarget;
        return {
            x: Math.min(Math.max(((event.clientX - bounds.left) / bounds.width) * width, 0), width - 1),
            y: Math.min(Math.max(((event.clientY - bounds.top) / bounds.height) * height, 0), height - 1),
        };
    };

    const boxBetween = (a: { x: number; y: number }, b: { x: number; y: number }): Box => ({
        x0: Math.round(Math.min(a.x, b.x)),
        y0: Math.round(Math.min(a.y, b.y)),
        x1: Math.round(Math.max(a.x, b.x)),
        y1: Math.round(Math.max(a.y, b.y)),
    });

    const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
        const from = drag.current;
        drag.current = null;
        if (!from || !ready) return;
        const to = at(event);
        if (mode === 'box') {
            const drawn = boxBetween(from, to);
            // A tap is not a box
            if (drawn.x1 - drawn.x0 > 4 && drawn.y1 - drawn.y0 > 4) select(points, drawn);
        } else {
            select([...points, { ...to, keep: mode === 'keep' && !event.altKey }], box);
        }
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLCanvasElement>) => {
        if (!photo || !ready) return;
        const { width, height } = photo.canvas;
        const from = cursor ?? { x: width / 2, y: height / 2 };
        const arrow = ARROWS[event.key];
        if (arrow) {
            event.preventDefault();
            const step = Math.max(width, height) * (event.shiftKey ? 0.1 : 0.02);
            setCursor({
                x: Math.min(Math.max(from.x + arrow[0] * step, 0), width - 1),
                y: Math.min(Math.max(from.y + arrow[1] * step, 0), height - 1),
            });
        } else if (event.key === 'Enter' && mode !== 'box') {
            event.preventDefault();
            select([...points, { ...from, keep: mode === 'keep' }], box);
        }
    };

    const download = (kind: 'cutout' | 'mask') => {
        if (!photo || !alpha) return;
        const { width, height } = photo.canvas;
        const canvas = canvasOf(width, height);
        const context = contextOf(canvas);
        context.drawImage(photo.canvas, 0, 0);
        const pixels = kind === 'mask' ? new ImageData(width, height) : context.getImageData(0, 0, width, height);
        alpha.forEach((value, i) => {
            if (kind === 'mask') pixels.data.set([value, value, value, 255], i * 4);
            else pixels.data[i * 4 + 3] = (pixels.data[i * 4 + 3] * value) / 255;
        });
        context.putImageData(pixels, 0, 0);
        const name = photo.file.name.replace(/\.[^.]+$/, '');
        canvas.toBlob((blob) => blob && save(blob, `${name}-${kind}.png`), 'image/png');
    };

    const toBackgroundRemover = () => {
        if (!photo) return;
        handOff(photo.file, '/tools/background-remover');
        router.push('/tools/background-remover');
    };

    return (
        <div className="w-full space-y-5">
            {!photo && (
                <>
                    <StartSheet
                        dropzone={dropzone}
                        title="Drop a photo here"
                        hint="JPG, PNG, WebP or AVIF. Then click the thing you want cut out"
                        action="Choose a photo"
                        inputId="cut-file"
                        scene={<ClickToCutScene />}
                        onFiles={([file]) => void open(file)}
                        sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                    />
                    <ModelPicker
                        legend="Model"
                        hint="Segment Anything. Downloaded once."
                        name="cut-model"
                        value={model}
                        onChange={(id) => {
                            clear();
                            setReady(false);
                            setModel(id as CutModelId);
                        }}
                        options={CUT_MODEL_IDS.map((id) => ({ ...CUT_MODELS[id], id, supported: true }))}
                    />

                    <DownloadRows ids={[CUT_MODELS[model].downloadId]} />
                    <p role="status" className={busy ? 'text-ink' : 'sr-only'}>
                        {busy}
                    </p>
                    {error && (
                        <p role="alert" className="font-medium text-error-600">
                            {error}
                        </p>
                    )}
                </>
            )}

            {photo && (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="tool-stage min-w-0 space-y-3" aria-label="Photo">
                        <div className="flex flex-wrap items-center gap-3">
                            <div role="radiogroup" aria-label="What a click does" className="inline-flex gap-1">
                                {MODES.map((item) => (
                                    <button
                                        key={item.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={mode === item.value}
                                        className={cn(
                                            'min-h-11 rounded-md px-3 font-medium',
                                            mode === item.value
                                                ? 'bg-marker text-[#0a1a2a]'
                                                : 'text-ink hover:bg-washi-deep',
                                        )}
                                        onClick={() => setMode(item.value)}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                className="link-action disabled:opacity-40"
                                disabled={!points.length && !box}
                                onClick={() => (points.length ? select(points.slice(0, -1), box) : select([], null))}
                            >
                                <ArrowCounterClockwise className="size-4" weight="bold" aria-hidden="true" />
                                Undo
                            </button>
                            <button
                                type="button"
                                className="link-action disabled:opacity-40"
                                disabled={!points.length && !box}
                                onClick={clear}
                            >
                                <Trash className="size-4" weight="bold" aria-hidden="true" />
                                Clear selection
                            </button>
                            <p className="text-[0.9375rem] text-gray-600">
                                {ready
                                    ? 'Click the object. Alt-click or “Remove” leaves a part out.'
                                    : !saved
                                      ? 'Choose a selection model to start.'
                                      : 'Preparing the photo…'}
                                {timing.decode !== undefined && ` Last click: ${(timing.decode / 1000).toFixed(2)} s.`}
                            </p>
                        </div>
                        <canvas
                            ref={view}
                            tabIndex={0}
                            role="application"
                            aria-label="Photo. Arrow keys move a marker and Enter selects there."
                            className={cn(
                                'mx-auto h-auto max-h-[70vh] max-w-full touch-none',
                                ready && 'cursor-crosshair',
                            )}
                            onPointerDown={(event) => {
                                event.currentTarget.setPointerCapture(event.pointerId);
                                drag.current = at(event);
                            }}
                            onPointerMove={(event) => {
                                if (drag.current && mode === 'box') setBox(boxBetween(drag.current, at(event)));
                            }}
                            onPointerUp={onPointerUp}
                            onKeyDown={onKeyDown}
                        />
                        <AddFiles dropzone={dropzone} label="Choose another photo" inputId="cut-file" />
                    </section>
                    <div className="tool-side min-w-0 space-y-5">
                        <h2 className="text-xl font-semibold text-ink">Cut it out</h2>
                        <ModelPicker
                            legend="Model"
                            hint="Segment Anything. Downloaded once."
                            name="cut-model"
                            value={model}
                            onChange={(id) => {
                                clear();
                                setReady(false);
                                setModel(id as CutModelId);
                            }}
                            options={CUT_MODEL_IDS.map((id) => ({ ...CUT_MODELS[id], id, supported: true }))}
                        />

                        <DownloadRows ids={[CUT_MODELS[model].downloadId]} />
                        <p role="status" className={busy ? 'text-ink' : 'sr-only'}>
                            {busy}
                        </p>
                        {error && (
                            <p role="alert" className="font-medium text-error-600">
                                {error}
                            </p>
                        )}
                        <div className="tool-action flex flex-wrap gap-x-5 gap-y-3">
                            <label className="block w-full space-y-1 font-medium text-ink">
                                Grow or shrink
                                <input
                                    type="range"
                                    className="block h-11 w-full accent-primary"
                                    min={-10}
                                    max={10}
                                    value={grow}
                                    onChange={(event) => setGrow(Number(event.target.value))}
                                />
                            </label>
                            <label className="block w-full space-y-1 font-medium text-ink">
                                Soften edge
                                <input
                                    type="range"
                                    className="block h-11 w-full accent-primary"
                                    min={0}
                                    max={12}
                                    value={soften}
                                    onChange={(event) => setSoften(Number(event.target.value))}
                                />
                            </label>
                            <button
                                type="button"
                                className="btn-primary"
                                disabled={!alpha}
                                onClick={() => download('cutout')}
                            >
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                Transparent PNG
                            </button>
                            <button
                                type="button"
                                className="link-action disabled:opacity-40"
                                disabled={!alpha}
                                onClick={() => download('mask')}
                            >
                                Mask PNG
                            </button>
                        </div>
                        <button type="button" className="link-action text-left" onClick={toBackgroundRemover}>
                            Want the whole background gone at once? Open this photo in Background Remover
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
