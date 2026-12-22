'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ImageToSvgScene } from './image-to-svg-scene';
import { useEffect, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { assertDownloaded } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { downloadAll } from '@/lib/batch-download';
import { enginePath } from '@/lib/engine-path';
import { useDropzone } from '@/lib/file-drop';
import { DEFAULT_SETTINGS, flatten, pathCount, traceOptions, type Settings } from '../lib/options';

/** Larger pictures are scaled down: tracing time and SVG size grow with the pixels. */
const MAX_SIDE = 2048;

const size = (bytes: number) =>
    bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

interface Source {
    name: string;
    bytes: number;
    url: string;
    image: ImageData;
}

interface Result {
    blob: Blob;
    url: string;
    paths: number;
}

async function decode(file: File): Promise<ImageData> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot read the picture.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return context.getImageData(0, 0, canvas.width, canvas.height);
}

export function ImageToSvg() {
    const ready = useDownloaded('vtracer');
    const worker = useRef<Worker | null>(null);
    const [source, setSource] = useState<Source | null>(null);
    const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
    const [result, setResult] = useState<Result | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => () => worker.current?.terminate(), []);
    useEffect(() => () => URL.revokeObjectURL(source?.url ?? ''), [source]);
    useEffect(() => () => URL.revokeObjectURL(result?.url ?? ''), [result]);

    const cancel = () => {
        worker.current?.terminate();
        worker.current = null;
        setBusy(false);
    };

    const fail = (message: string) => {
        cancel();
        setError(message);
    };

    const trace = async (picture: Source) => {
        cancel();
        setError(null);
        try {
            await assertDownloaded('vtracer');
        } catch (failure) {
            fail(failure instanceof Error ? failure.message : String(failure));
            return;
        }
        setBusy(true);
        const next = new Worker(enginePath('/vendor/vtracer/worker.js'));
        worker.current = next;
        next.onmessage = ({ data }: MessageEvent<{ svg?: string; error?: string }>) => {
            if (!data.svg) return fail(data.error ?? 'This picture could not be traced.');
            const blob = new Blob([data.svg], { type: 'image/svg+xml' });
            setResult({ blob, url: URL.createObjectURL(blob), paths: pathCount(data.svg) });
            cancel();
        };
        next.onerror = () => fail('The tracer stopped. Try a smaller picture or less detail.');
        const { width, height, data } = picture.image;
        const pixels = new Uint8Array(data);
        if (settings.mode === 'bw') flatten(pixels);
        next.postMessage({ pixels, width, height, options: traceOptions(settings) }, [pixels.buffer]);
    };

    const open = async (file: File) => {
        cancel();
        setError(null);
        setResult(null);
        try {
            const image = await decode(file);
            const picture = { name: file.name, bytes: file.size, url: URL.createObjectURL(file), image };
            setSource(picture);
            await trace(picture);
        } catch {
            setSource(null);
            setError('This file could not be read as a picture.');
        }
    };

    const dropzone = useDropzone({
        onDrop: (files: File[]) => files[0] && void open(files[0]),
        accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.avif'] },
        multiple: false,
        disabled: !ready,
    });

    const slider = (key: 'detail' | 'smoothing' | 'colours' | 'threshold', label: string, min: number, max: number) => (
        <label className="block space-y-1 text-sm font-semibold text-ink">
            <span className="flex justify-between">
                {label}
                <span className="font-normal text-gray-600">{settings[key]}</span>
            </span>
            <input
                type="range"
                className="w-full"
                min={min}
                max={max}
                value={settings[key]}
                onChange={(event) => setSettings({ ...settings, [key]: Number(event.target.value) })}
            />
        </label>
    );

    const figure = (title: string, url: string | undefined, facts: string) => (
        <figure className="panel space-y-3 p-4">
            <figcaption className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-semibold text-ink">{title}</span>
                <span className="text-gray-600">{facts}</span>
            </figcaption>
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white">
                {url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a local object URL
                    <img src={url} alt={title} className="size-full object-contain" />
                ) : (
                    <span className="text-sm text-gray-600">{busy ? 'Tracing…' : 'No result yet'}</span>
                )}
            </div>
        </figure>
    );

    return (
        <div className="w-full space-y-5">
            {source ? (
                <div className="flex flex-wrap items-center gap-3">
                    <AddFiles
                        dropzone={dropzone}
                        label="Choose another picture"
                        inputId="trace-file"
                        disabled={!ready}
                    />
                    <p className="min-w-0 text-base font-semibold break-all text-ink">{source.name}</p>
                </div>
            ) : (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a picture here"
                    hint={ready ? 'PNG, JPG, WebP, GIF, BMP or AVIF' : 'Download the engine first'}
                    action="Choose a picture"
                    inputId="trace-file"
                    scene={<ImageToSvgScene />}
                    onFiles={([file]) => void open(file)}
                    sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                    disabled={!ready}
                />
            )}
            <div className="panel p-4 sm:p-5">
                <DownloadRows ids={['vtracer']} />
            </div>

            {error && (
                <p role="alert" className="panel p-4 text-sm font-medium text-error-600">
                    {error}
                </p>
            )}

            {source && (
                <>
                    <form
                        className="panel grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            void trace(source);
                        }}
                    >
                        <label className="block space-y-1 text-sm font-semibold text-ink">
                            Mode
                            <select
                                className="field h-11 w-full px-3 font-normal"
                                value={settings.mode}
                                onChange={(event) =>
                                    setSettings({ ...settings, mode: event.target.value === 'bw' ? 'bw' : 'colour' })
                                }
                            >
                                <option value="colour">Colour</option>
                                <option value="bw">Black and white</option>
                            </select>
                        </label>
                        {slider('detail', 'Detail', 1, 10)}
                        {slider('smoothing', 'Smoothing', 0, 10)}
                        {settings.mode === 'bw'
                            ? slider('threshold', 'Black threshold', 1, 254)
                            : slider('colours', 'Colours', 2, 64)}
                        <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-4">
                            <button type="submit" className="btn-primary text-sm" disabled={busy || !ready}>
                                {busy ? 'Tracing…' : 'Trace again'}
                            </button>
                            {busy && (
                                <button type="button" className="btn-secondary text-sm" onClick={cancel}>
                                    Cancel
                                </button>
                            )}
                            {result && (
                                <button
                                    type="button"
                                    className="btn-secondary text-sm"
                                    disabled={busy}
                                    onClick={() => {
                                        const name = `${source.name.replace(/\.[^.]+$/, '')}.svg`;
                                        void downloadAll([{ name, blob: result.blob }], name);
                                    }}
                                >
                                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                    Download SVG
                                </button>
                            )}
                        </div>
                    </form>
                    <div className="grid gap-5 md:grid-cols-2" aria-live="polite">
                        {figure(
                            'Source',
                            source.url,
                            `${source.image.width} × ${source.image.height} · ${size(source.bytes)}`,
                        )}
                        {figure(
                            'SVG',
                            result?.url,
                            result ? `${size(result.blob.size)} · ${result.paths.toLocaleString('en-US')} paths` : '',
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
