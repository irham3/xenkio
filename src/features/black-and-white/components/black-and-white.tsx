'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { DownloadSimple, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choice, DriveLinkImport } from '@/components/shared';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { save } from '@/lib/batch-download';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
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
    const { getRootProps, getInputProps } = useDropzone({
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
            <section className="space-y-4" aria-label="Image">
                {source && <StepHeading step={1}>Image</StepHeading>}
                <div
                    {...getRootProps({ 'aria-label': 'Choose an image' })}
                    className={cn(
                        'dropzone flex cursor-pointer flex-col items-center justify-center gap-2 text-center',
                        source ? 'p-4' : 'px-6 py-14 sm:py-20',
                        dragging && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
                    {!source && <UploadSimple className="size-8 text-brand" weight="bold" aria-hidden />}
                    <p className="text-base font-medium text-ink">
                        {dragging
                            ? 'Drop to open the image'
                            : source
                              ? 'Choose another image'
                              : 'Drop a colour photo anywhere on this page, or click to choose'}
                    </p>
                    {!source && (
                        <p className="text-sm text-gray-600">
                            PNG, JPEG, WebP or AVIF, up to 40 megapixels. It stays on this device
                        </p>
                    )}
                </div>
                <DriveLinkImport onFile={(file) => addFiles([file])} />
                {error && (
                    <p role="alert" className="text-sm text-red-700">
                        {error}
                    </p>
                )}
            </section>

            {source && (
                <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                    <StepHeading step={2}>Adjust and download</StepHeading>
                    <CompareView
                        before={source.url}
                        after={<canvas ref={previewRef} className="block size-full" />}
                        width={source.full.width}
                        height={source.full.height}
                        zoom="fit"
                        beforeAlt="Before: the original picture"
                        afterAlt="After: the black and white picture"
                    />
                    <fieldset className="space-y-1.5">
                        <legend className="text-sm font-medium text-ink">Filter</legend>
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {FILTER_CHOICES.map((id) => (
                                <label
                                    key={id}
                                    className="block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                >
                                    <input
                                        type="radio"
                                        name="bw-filter"
                                        className="sr-only"
                                        checked={settings.filter === id}
                                        onChange={() => update({ filter: id })}
                                    />
                                    <span className="block text-sm font-medium text-ink">{FILTERS[id].label}</span>
                                    <span className="mt-0.5 block text-xs text-gray-600">{FILTERS[id].hint}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <div className="space-y-2">
                        <div className="flex items-baseline justify-between">
                            <span id={contrastId} className="text-sm font-medium text-ink">
                                Contrast
                            </span>
                            <span className="font-mono text-xs text-gray-600">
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
                    <Choice
                        legend="Tone"
                        name="bw-tone"
                        options={TONE_OPTIONS}
                        value={settings.tone}
                        onChange={(tone) => update({ tone })}
                    />
                    <Choice
                        legend="Format"
                        name="bw-format"
                        options={FORMAT_OPTIONS}
                        value={format}
                        onChange={setFormat}
                    />
                    {format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                    {format !== 'image/png' && (
                        <div className="space-y-2">
                            <div className="flex items-baseline justify-between">
                                <span id={qualityId} className="text-sm font-medium text-ink">
                                    Quality
                                </span>
                                <span className="font-mono text-xs text-gray-600">{Math.round(quality * 100)}</span>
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
                    <div className="flex flex-wrap items-center gap-3">
                        <Button className="h-12 px-8" disabled={saving} onClick={() => void download()}>
                            <DownloadSimple weight="bold" aria-hidden />
                            {saving ? 'Saving' : 'Download'}
                        </Button>
                        <span className="font-mono text-xs text-gray-600 tabular-nums">
                            {source.full.width} × {source.full.height} px
                        </span>
                    </div>
                </section>
            )}
        </div>
    );
}
