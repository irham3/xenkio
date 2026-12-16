'use client';

import { useEffect, useRef, useState } from 'react';
import { DownloadSimple, FilmStrip, Pause, Play, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { save } from '@/lib/batch-download';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { CLIP_SECONDS, makeClip } from '../lib/clip';
import { paint, type Palette } from '../lib/colormap';
import type { DepthRequest, DepthResponse } from '../lib/depth.worker';
import { DEPTH_MODELS, type DepthModelId } from '../lib/models';
import { camera, type Path } from '../lib/motion';
import { createRenderer } from '../lib/renderer';

/** Larger photos are reduced; the model itself works at about 518 px. */
const MAX_SIDE = 2048;
const PATHS: { value: Path; label: string }[] = [
    { value: 'circle', label: 'Circle' },
    { value: 'sideways', label: 'Side to side' },
    { value: 'push', label: 'Move in' },
];

interface Photo {
    name: string;
    canvas: HTMLCanvasElement;
}

interface Result {
    depth: Uint8Array;
    grey: HTMLCanvasElement;
    ms: number;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

function canvasOf(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

function depthCanvas(depth: Uint8Array, width: number, height: number, palette: Palette) {
    const canvas = canvasOf(width, height);
    canvas.getContext('2d')?.putImageData(new ImageData(paint(depth, palette), width, height), 0, 0);
    return canvas;
}

async function readPhoto(file: File): Promise<Photo> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = canvasOf(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return { name: file.name.replace(/\.[^.]+$/, ''), canvas };
}

export function DepthPhoto() {
    const [model, setModel] = useState<DepthModelId>('compact');
    const [hasF16, setHasF16] = useState(false);
    const [photo, setPhoto] = useState<Photo | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [palette, setPalette] = useState<Palette>('grey');
    const [path, setPath] = useState<Path>('circle');
    const [strength, setStrength] = useState(1);
    const [playing, setPlaying] = useState(true);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const worker = useRef<Worker | null>(null);
    const latest = useRef(0);
    const stage = useRef<HTMLCanvasElement>(null);
    const map = useRef<HTMLCanvasElement>(null);

    const saved = useDownloaded(DEPTH_MODELS[model].downloadId);

    useEffect(() => {
        void detectDevice().then(({ f16 }) => setHasF16(f16));
        // Someone who asked for less motion starts with a still picture
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
        return () => worker.current?.terminate();
    }, []);

    const estimate = (target: Photo) => {
        const id = ++latest.current;
        setError(null);
        setResult(null);
        setBusy('Measuring depth…');
        worker.current ??= new Worker(new URL('../lib/depth.worker.ts', import.meta.url), { type: 'module' });
        const fail = (reason: string) => {
            worker.current?.terminate();
            worker.current = null;
            setError(`The depth could not be measured: ${reason}`);
            setBusy(null);
        };
        worker.current.onerror = () => fail('the model stopped.');
        worker.current.onmessage = ({ data }: MessageEvent<DepthResponse>) => {
            if (data.id !== latest.current) return;
            if (data.type === 'error') return fail(data.error);
            const grey = depthCanvas(data.depth, data.width, data.height, 'grey');
            setResult({ depth: data.depth, grey, ms: data.ms });
            setBusy(null);
        };
        const { width, height } = target.canvas;
        const context = target.canvas.getContext('2d');
        if (!context) return fail('this browser cannot read the photo.');
        const image = context.getImageData(0, 0, width, height);
        worker.current.postMessage({ id, model, image } satisfies DepthRequest, [image.data.buffer]);
    };

    const open = async (file: File) => {
        setError(null);
        setResult(null);
        try {
            const opened = await readPhoto(file);
            setPhoto(opened);
            if (saved) estimate(opened);
        } catch {
            setError(`${file.name} could not be read as a photo.`);
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files: File[]) => files[0] && void open(files[0]),
        accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.avif'] },
        multiple: false,
    });

    useEffect(() => {
        const canvas = stage.current;
        if (!canvas || !photo || !result) return;
        canvas.width = photo.canvas.width;
        canvas.height = photo.canvas.height;
        let renderer: ReturnType<typeof createRenderer>;
        try {
            renderer = createRenderer(canvas, photo.canvas, result.grey);
        } catch (failure) {
            const timer = window.setTimeout(() => setError(message(failure)));
            return () => window.clearTimeout(timer);
        }
        let frame = 0;
        const draw = (time: number) => {
            renderer.draw(camera(path, (time / 1000 / CLIP_SECONDS) % 1, strength));
            if (playing) frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);
        return () => {
            cancelAnimationFrame(frame);
            renderer.dispose();
        };
    }, [photo, result, path, strength, playing]);

    useEffect(() => {
        const canvas = map.current;
        if (!canvas || !photo || !result) return;
        const { width, height } = result.grey;
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')?.drawImage(depthCanvas(result.depth, width, height, palette), 0, 0);
    }, [photo, result, palette]);

    const saveDepth = () => map.current?.toBlob((blob) => blob && save(blob, `${photo?.name}-depth.png`), 'image/png');

    const saveClip = async () => {
        if (!photo || !result) return;
        setError(null);
        try {
            const clip = await makeClip(photo.canvas, result.grey, path, strength, (ratio) =>
                setBusy(`Making the clip… ${Math.round(ratio * 100)}%`),
            );
            save(clip.blob, `${photo.name}-3d.${clip.extension}`);
        } catch (failure) {
            setError(message(failure));
        }
        setBusy(null);
    };

    return (
        <div className="w-full space-y-5">
            <ModelPicker
                legend="Model"
                hint="Depth Anything V2 Small. Downloaded once."
                name="depth-model"
                disabled={Boolean(busy)}
                value={model}
                onChange={(id) => {
                    setModel(id as DepthModelId);
                    setResult(null);
                }}
                options={(Object.keys(DEPTH_MODELS) as DepthModelId[]).map((id) => ({
                    ...DEPTH_MODELS[id],
                    id,
                    supported: DEPTH_MODELS[id].device === 'wasm' || hasF16,
                }))}
            />
            <div className="panel p-4">
                <DownloadRows ids={[DEPTH_MODELS[model].downloadId]} />
            </div>

            <div
                {...getRootProps()}
                className={cn(
                    'dropzone cursor-pointer p-8 text-center',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} id="depth-file" aria-label="Choose a photo" />
                <UploadSimple className="mx-auto mb-3 size-8 text-brand" weight="bold" />
                <p className="text-base font-semibold text-gray-700">
                    {photo ? 'Choose another photo' : 'Drop a photo or click to choose'}
                </p>
                <p className="text-sm text-gray-600">JPG, PNG, WebP or AVIF. Nothing is uploaded.</p>
                <DriveLinkImport onFile={(file) => void open(file)} />
            </div>

            <p role="status" className={busy ? 'panel p-4 text-sm text-ink' : 'sr-only'}>
                {busy}
            </p>
            {error && (
                <p role="alert" className="panel p-4 text-sm font-medium text-error-600">
                    {error}
                </p>
            )}
            {photo && !result && !busy && (
                <button type="button" className="btn-primary text-sm" disabled={!saved} onClick={() => estimate(photo)}>
                    {saved ? 'Measure depth' : 'Download the model above first'}
                </button>
            )}

            {photo && result && (
                <div className="grid items-start gap-5 lg:grid-cols-2">
                    <figure className="panel space-y-3 p-4">
                        <figcaption className="text-sm font-semibold text-ink">3D photo</figcaption>
                        <canvas
                            ref={stage}
                            role="img"
                            aria-label="The photo, moving with depth"
                            className="mx-auto h-auto max-h-[60vh] max-w-full"
                        />
                        <div className="flex flex-wrap items-end gap-3">
                            <button
                                type="button"
                                className="btn-secondary text-sm"
                                aria-label={playing ? 'Pause the movement' : 'Play the movement'}
                                onClick={() => setPlaying(!playing)}
                            >
                                {playing ? (
                                    <Pause className="size-4" weight="bold" />
                                ) : (
                                    <Play className="size-4" weight="bold" />
                                )}
                            </button>
                            <label className="block space-y-1 text-sm font-semibold text-ink">
                                Movement
                                <select
                                    className="field h-11 px-3 font-normal"
                                    value={path}
                                    onChange={(event) => setPath(event.target.value as Path)}
                                >
                                    {PATHS.map((item) => (
                                        <option key={item.value} value={item.value}>
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="block min-w-40 flex-1 space-y-1 text-sm font-semibold text-ink">
                                Strength
                                <input
                                    type="range"
                                    className="block h-11 w-full"
                                    min={0.3}
                                    max={2}
                                    step={0.1}
                                    value={strength}
                                    onChange={(event) => setStrength(Number(event.target.value))}
                                />
                            </label>
                        </div>
                        <button
                            type="button"
                            className="btn-primary text-sm"
                            disabled={Boolean(busy)}
                            onClick={() => void saveClip()}
                        >
                            <FilmStrip className="size-4" weight="bold" aria-hidden="true" />
                            Download {CLIP_SECONDS}-second clip
                        </button>
                    </figure>
                    <figure className="panel space-y-3 p-4">
                        <figcaption className="text-sm">
                            <span className="font-semibold text-ink">Depth map</span>{' '}
                            <span className="text-gray-600">
                                lighter is nearer · measured in {(result.ms / 1000).toFixed(1)} s
                            </span>
                        </figcaption>
                        <canvas
                            ref={map}
                            role="img"
                            aria-label="Depth map of the photo"
                            className="mx-auto h-auto max-h-[60vh] max-w-full"
                        />
                        <div className="flex flex-wrap items-end gap-3">
                            <label className="block space-y-1 text-sm font-semibold text-ink">
                                Colours
                                <select
                                    className="field h-11 px-3 font-normal"
                                    value={palette}
                                    onChange={(event) => setPalette(event.target.value as Palette)}
                                >
                                    <option value="grey">Greyscale</option>
                                    <option value="colour">Colour</option>
                                </select>
                            </label>
                            <button type="button" className="btn-secondary text-sm" onClick={saveDepth}>
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                Download PNG
                            </button>
                        </div>
                    </figure>
                </div>
            )}
        </div>
    );
}
