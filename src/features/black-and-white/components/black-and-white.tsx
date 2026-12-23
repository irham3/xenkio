'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { BlackAndWhiteScene } from './black-and-white-scene';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { save } from '@/lib/batch-download';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { useDropzone } from '@/lib/file-drop';
import { FILTERS, monochrome, TONE_LABELS, type Filter, type MonoSettings, type Tone } from '../lib/mono';

const MAX_PIXELS = 40_000_000;
/** The live preview is drawn at this longest side, so sliders stay smooth on large photos. */
const PREVIEW_SIDE = 2048;
const FILTER_CHOICES = Object.keys(FILTERS) as Filter[];
const TONE_OPTIONS = Object.entries(TONE_LABELS) as [Tone, string][];
const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/jpeg', 'JPEG'],
    ['image/webp', 'WebP'],
];
const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);

interface Source {
    name: string;
    url: string;
    full: HTMLCanvasElement;
    preview: ImageData;
}

async function openImage(file: File): Promise<Source> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    try {
        const { width, height } = bitmap;
        if (width * height > MAX_PIXELS) {
            throw new Error(`This picture is ${Math.round((width * height) / 1e6)} MP. Shrink it below 40 MP first.`);
        }
        const full = createCanvas(width, height);
        context2d(full).drawImage(bitmap, 0, 0);
        const scale = Math.min(1, PREVIEW_SIDE / Math.max(width, height));
        const small = createCanvas(Math.round(width * scale), Math.round(height * scale));
        const context = context2d(small);
        context.imageSmoothingQuality = 'high';
        context.drawImage(bitmap, 0, 0, small.width, small.height);
        const preview = context.getImageData(0, 0, small.width, small.height);
        return { name: file.name, url: URL.createObjectURL(file), full, preview };
    } finally {
        bitmap.close();
    }
}

export function BlackAndWhite() {
    const [source, setSource] = useState<Source | null>(null);
    const [settings, setSettings] = useState<MonoSettings>({ filter: 'natural', contrast: 0, tone: 'neutral' });
    const [format, setFormat] = useState<OutputFormat>('image/png');
    const [quality, setQuality] = useState(0.9);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const previewRef = useRef<HTMLCanvasElement>(null);
    const contrastId = useId();
    const qualityId = useId();

    useEffect(() => {
        if (!source) return;
        return () => URL.revokeObjectURL(source.url);
    }, [source]);

    useEffect(() => {
        const canvas = previewRef.current;
        if (!source || !canvas) return;
        const { width, height, data } = source.preview;
        const pixels = new Uint8ClampedArray(data);
        monochrome(pixels, settings);
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')?.putImageData(new ImageData(pixels, width, height), 0, 0);
    }, [source, settings]);

    const addFiles = useCallback((files: File[]) => {
        const file = files.find(isImage);
        if (!file) {
            toast.error('Choose an image: PNG, JPEG, WebP, AVIF, GIF or BMP.');
            return;
        }
        setError(null);
        openImage(file).then(setSource, (problem: unknown) =>
            setError(isMemoryError(problem) ? TOO_LARGE : problem instanceof Error ? problem.message : TOO_LARGE),
        );
    }, []);
    const dragging = useWindowDrop(addFiles, true);
    const dropzone = useDropzone({
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        accept: { 'image/*': [] },
    });

    const update = (change: Partial<MonoSettings>) => setSettings((current) => ({ ...current, ...change }));

    const download = async () => {
        if (!source) return;
        setSaving(true);
        try {
            const { width, height } = source.full;
            const image = context2d(source.full).getImageData(0, 0, width, height);
            monochrome(image.data, settings);
            const out = createCanvas(width, height);
            context2d(out).putImageData(image, 0, 0);
            const file = await exportCanvas(out, source.name, 'bw', format, quality);
            save(file.blob, file.name);
        } catch (problem) {
            toast.error(
                isMemoryError(problem)
                    ? TOO_LARGE
                    : problem instanceof Error
                      ? problem.message
                      : 'The file could not be saved.',
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="w-full space-y-6">
            {!source ? (
                <section className="space-y-4" aria-label="Image">
                    <StartSheet
                        dropzone={{ ...dropzone, isDragActive: dragging }}
                        title="Drop a colour photo here"
                        hint="PNG, JPEG, WebP or AVIF, up to 40 megapixels. It stays on this device"
                        action="Choose a photo"
                        scene={<BlackAndWhiteScene />}
                        onFiles={addFiles}
                        sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                    />
                    {error && (
                        <p role="alert" className="text-[0.9375rem] text-error-600">
                            {error}
                        </p>
                    )}
                </section>
            ) : (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="tool-stage min-w-0 space-y-4" aria-label="Image">
                        <CompareView
                            before={source.url}
                            after={<canvas ref={previewRef} className="block size-full" />}
                            width={source.full.width}
                            height={source.full.height}
                            zoom="fit"
                            beforeAlt="Before: the original picture"
                            afterAlt="After: the black and white picture"
                            beforeLabel="Colour"
                            afterLabel="Black and white"
                        />
                        <AddFiles dropzone={{ ...dropzone, isDragActive: dragging }} label="Choose another image" />
                        {error && (
                            <p role="alert" className="text-[0.9375rem] text-error-600">
                                {error}
                            </p>
                        )}
                    </section>
                    <div className="tool-side min-w-0 space-y-5">
                        <h2 className="text-xl font-semibold text-ink">Adjust and download</h2>
                        <fieldset className="space-y-1.5">
                            <legend className="mb-1 font-medium text-ink">Filter</legend>
                            <div className="space-y-1">
                                {FILTER_CHOICES.map((id) => (
                                    <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                                        <input
                                            type="radio"
                                            name="bw-filter"
                                            checked={settings.filter === id}
                                            onChange={() => update({ filter: id })}
                                            className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                                        />
                                        <span className="min-w-0">
                                            <span className="block font-medium text-ink">{FILTERS[id].label}</span>
                                            <span className="block text-[0.9375rem] text-gray-600">
                                                {FILTERS[id].hint}
                                            </span>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <div className="space-y-2">
                            <div className="flex items-baseline justify-between">
                                <span id={contrastId} className="font-medium text-ink">
                                    Contrast
                                </span>
                                <span className="text-gray-600">
                                    {settings.contrast > 0 ? '+' : ''}
                                    {Math.round(settings.contrast * 100)}%
                                </span>
                            </div>
                            <Slider
                                aria-labelledby={contrastId}
                                className="py-3"
                                min={-0.5}
                                max={0.5}
                                step={0.05}
                                value={[settings.contrast]}
                                onValueChange={([contrast]) => update({ contrast })}
                            />
                        </div>
                        <Choices
                            showLegend
                            legend="Tone"
                            name="bw-tone"
                            options={TONE_OPTIONS.map(([value, label]) => ({ value, label }))}
                            value={settings.tone}
                            onChange={(tone) => update({ tone })}
                        />
                        <Choices
                            showLegend
                            legend="Format"
                            name="bw-format"
                            options={FORMAT_OPTIONS.map(([value, label]) => ({ value, label }))}
                            value={format}
                            onChange={setFormat}
                        />
                        {format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                        {format !== 'image/png' && (
                            <div className="space-y-2">
                                <div className="flex items-baseline justify-between">
                                    <span id={qualityId} className="font-medium text-ink">
                                        Quality
                                    </span>
                                    <span className="text-gray-600">{Math.round(quality * 100)}</span>
                                </div>
                                <Slider
                                    aria-labelledby={qualityId}
                                    className="py-3"
                                    min={0.4}
                                    max={1}
                                    step={0.05}
                                    value={[quality]}
                                    onValueChange={([value]) => setQuality(value)}
                                />
                            </div>
                        )}
                        <div className="tool-action flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                className="btn-primary"
                                disabled={saving}
                                onClick={() => void download()}
                            >
                                <DownloadSimple weight="bold" aria-hidden />
                                {saving ? 'Saving' : 'Download'}
                            </button>
                            <span className="text-gray-600 tabular-nums">
                                {source.full.width} × {source.full.height} px
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
