'use client';

import { useCallback, useId, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowCounterClockwise, DownloadSimple, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choice, DriveLinkImport, EmptyState } from '@/components/shared';
import { BatchList } from '@/components/tools/batch-list';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { DownloadRows } from '@/components/tools/download-rows';
import { downloadAll, save } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { DEFAULT_SETTINGS, UPSCALE_MODELS } from '../constants';
import { settingsKey, useImageUpscaler, type Activity, type UpscaledImage } from '../hooks/use-image-upscaler';
import { useWindowDrop } from '@/hooks/use-window-drop';
import type { OutputFormat, SizeChoice, UpscaleModelId } from '../types';
import { CompareView } from '@/components/tools/compare-view';

const MB = 1024 * 1024;
const megabytes = (bytes: number) => `${(bytes / MB).toFixed(bytes < 10 * MB ? 1 : 0)} MB`;
const fileSize = (bytes: number) => (bytes < MB ? `${Math.max(1, Math.round(bytes / 1024))} KB` : megabytes(bytes));
const seconds = (value: number) => (value < 10 ? `${value.toFixed(1)} s` : `${Math.round(value)} s`);
const deviceName = (device: UpscaledImage['device']) => (device === 'webgpu' ? 'graphics card' : 'processor');
const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);

const SIZE_OPTIONS: [SizeChoice, string][] = [
    ['2x', '2×'],
    ['4x', '4×'],
    ['width', 'Fit to width'],
];
const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/webp', 'WebP'],
    ['image/jpeg', 'JPEG'],
];

function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const { download, tiles } = activity;
    const percent = download ? (download.loaded / download.total) * 100 : tiles ? (tiles.done / tiles.total) * 100 : 0;
    return (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-sm text-ink">
                    {download ? (
                        <>
                            Loading the model{' '}
                            <span className="font-mono text-xs text-gray-600">
                                {megabytes(download.loaded)} of {megabytes(download.total)}
                            </span>
                        </>
                    ) : tiles ? (
                        <>
                            Upscaling <span className="font-medium">{activity.fileName}</span>{' '}
                            <span className="font-mono text-xs text-gray-600">
                                {tiles.done} of {tiles.total} tiles
                            </span>
                            {activity.device && (
                                <span className="text-gray-600"> on the {deviceName(activity.device)}</span>
                            )}
                        </>
                    ) : (
                        <>
                            Opening <span className="font-medium">{activity.fileName}</span>
                        </>
                    )}
                </p>
                <Button size="sm" variant="outline" className="h-11" onClick={onCancel}>
                    Cancel all
                </Button>
            </div>
            <Progress
                value={percent}
                className="h-2"
                role="progressbar"
                aria-label="Progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(percent)}
            />
            {activity.note && <p className="text-xs text-gray-600">{activity.note}</p>}
        </div>
    );
}

export function ImageUpscaler() {
    const upscaler = useImageUpscaler();
    const {
        items,
        add,
        start,
        remove,
        retry,
        cancelOne,
        cancelAll,
        clear,
        isBusy,
        idleCount,
        done,
        settings,
        setSettings,
        resetSettings,
        activity,
        modelReady,
        stale,
        widthMissing,
    } = upscaler;
    useLeaveGuard(isBusy, cancelAll);
    const reduceMotion = useReducedMotion();
    const widthId = useId();
    const denoiseId = useId();
    const qualityId = useId();
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [zoom, setZoom] = useState<'fit' | 'actual'>('fit');

    const addImages = useCallback(
        (files: File[]) => {
            const images = files.filter(isImage);
            if (images.length < files.length)
                toast.error('Only images can be upscaled: PNG, JPEG, WebP, AVIF, GIF or BMP.');
            add(images);
        },
        [add],
    );
    const dragging = useWindowDrop(addImages, true);
    const { getRootProps, getInputProps } = useDropzone({
        // Rejected files are passed on too, so a wrong file gets the same message as a dropped one.
        onDrop: (files, rejected) => addImages([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: true,
        accept: { 'image/*': [] },
    });

    // The picture shown is the one picked, or the latest finished.
    const selected = done.find((item) => item.id === selectedId) ?? done.at(-1);
    const result = selected?.result;

    const model = UPSCALE_MODELS[settings.model];
    const update = (change: Partial<typeof settings>) => setSettings((current) => ({ ...current, ...change }));
    const isDefault = settingsKey(settings) === settingsKey(DEFAULT_SETTINGS);
    const downloadEvery = () =>
        void downloadAll(
            done.flatMap((item) => (item.result ? [{ name: item.result.name, blob: item.result.blob }] : [])),
            'upscaled-images.zip',
        );

    const runLabel = stale
        ? `Apply to ${items.length === 1 ? 'the image' : `${items.length} images`}`
        : `Upscale ${idleCount === 1 ? '1 image' : `${idleCount} images`}`;
    const canRun = !isBusy && (idleCount > 0 || stale);

    const dropTarget = (
        <div
            {...getRootProps({ 'aria-label': 'Choose images to upscale' })}
            className={cn(
                'dropzone flex cursor-pointer flex-col items-center justify-center gap-2 text-center',
                items.length > 0 ? 'p-5' : 'px-6 py-14 sm:py-20',
                dragging && 'border-primary bg-primary-50',
            )}
        >
            <input {...getInputProps()} />
            {items.length === 0 && <UploadSimple className="size-8 text-brand" weight="bold" aria-hidden />}
            <p className="text-base font-medium text-ink">
                {dragging
                    ? 'Drop to add the images'
                    : items.length > 0
                      ? 'Add more images'
                      : 'Drop images anywhere on this page, or click to choose'}
            </p>
            {items.length === 0 && (
                <p className="text-sm text-gray-600">
                    PNG, JPEG, WebP or AVIF. As many as you like; they stay on this device
                </p>
            )}
        </div>
    );

    return (
        <div className="w-full space-y-6">
            <section className="space-y-4" aria-labelledby="upscaler-add">
                {items.length > 0 && (
                    <StepHeading step={1} className="scroll-mt-24">
                        <span id="upscaler-add">Images</span>
                    </StepHeading>
                )}
                {dropTarget}
                <DriveLinkImport onFile={(file) => addImages([file])} />
            </section>

            {items.length > 0 && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <section className="panel h-fit space-y-6 p-5 sm:p-6 lg:sticky lg:top-24 lg:col-start-3 lg:row-start-1">
                        <StepHeading step={2}>Settings</StepHeading>
                        <fieldset disabled={isBusy} className="space-y-6 disabled:opacity-60">
                            <legend className="sr-only">Upscale settings</legend>

                            <fieldset className="space-y-2">
                                <legend className="mb-2 text-sm font-medium text-ink">Model</legend>
                                {(Object.keys(UPSCALE_MODELS) as UpscaleModelId[]).map((id) => {
                                    const option = UPSCALE_MODELS[id];
                                    return (
                                        <label
                                            key={id}
                                            className="block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                        >
                                            <input
                                                type="radio"
                                                name="upscale-model"
                                                className="sr-only"
                                                checked={settings.model === id}
                                                onChange={() => update({ model: id })}
                                            />
                                            <span className="flex items-baseline justify-between gap-3">
                                                <span className="text-sm font-medium text-ink">{option.label}</span>
                                            </span>
                                            <span className="mt-0.5 block text-xs text-gray-600">{option.hint}</span>
                                        </label>
                                    );
                                })}
                                <DownloadRows
                                    ids={Object.keys(UPSCALE_MODELS).map((id) => `upscale-${id}`)}
                                    compact
                                    className="pt-2"
                                />
                            </fieldset>

                            <div className="space-y-3 border-t border-dashed border-gray-200 pt-5">
                                <Choice
                                    legend="Size"
                                    name="upscale-size"
                                    options={SIZE_OPTIONS}
                                    value={settings.size}
                                    onChange={(size) => update({ size })}
                                />
                                {settings.size === 'width' && (
                                    <div className="space-y-1">
                                        <label htmlFor={widthId} className="text-sm text-gray-600">
                                            Width in pixels
                                        </label>
                                        <Input
                                            id={widthId}
                                            type="number"
                                            inputMode="numeric"
                                            min={1}
                                            step={1}
                                            value={settings.width || ''}
                                            onChange={(event) =>
                                                update({ width: Math.max(0, Math.round(Number(event.target.value))) })
                                            }
                                        />
                                        <p className="text-xs text-gray-600">
                                            Height follows the picture. An image stops at 4× its own width, and one
                                            already wider is cleaned up at its own size
                                        </p>
                                    </div>
                                )}
                            </div>

                            {model.denoise && (
                                <div className="space-y-2 border-t border-dashed border-gray-200 pt-5">
                                    <div className="flex items-baseline justify-between">
                                        <span id={denoiseId} className="text-sm font-medium text-ink">
                                            Noise cleanup
                                        </span>
                                        <span className="font-mono text-xs text-gray-600">
                                            {Math.round(settings.denoise * 100)}%
                                        </span>
                                    </div>
                                    <Slider
                                        aria-labelledby={denoiseId}
                                        min={0}
                                        max={100}
                                        step={5}
                                        value={[Math.round(settings.denoise * 100)]}
                                        onValueChange={([value]) => update({ denoise: value / 100 })}
                                        className="py-3"
                                    />
                                    <p className="text-xs text-gray-600">
                                        Raise it for grainy or noisy photos. Lower keeps skin and fine texture as they
                                        were
                                    </p>
                                </div>
                            )}

                            <div className="space-y-3 border-t border-dashed border-gray-200 pt-5">
                                <Choice
                                    legend="Save as"
                                    name="upscale-format"
                                    options={FORMAT_OPTIONS}
                                    value={settings.format}
                                    onChange={(format) => update({ format })}
                                />
                                {settings.format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                                {settings.format !== 'image/png' && (
                                    <div className="space-y-2">
                                        <div className="flex items-baseline justify-between">
                                            <span id={qualityId} className="text-sm font-medium text-ink">
                                                Quality
                                            </span>
                                            <span className="font-mono text-xs text-gray-600">
                                                {Math.round(settings.quality * 100)}%
                                            </span>
                                        </div>
                                        <Slider
                                            aria-labelledby={qualityId}
                                            min={50}
                                            max={100}
                                            step={1}
                                            value={[Math.round(settings.quality * 100)]}
                                            onValueChange={([value]) => update({ quality: value / 100 })}
                                            className="py-3"
                                        />
                                    </div>
                                )}
                            </div>
                        </fieldset>

                        <div className="space-y-3 border-t border-dashed border-gray-200 pt-5">
                            {isBusy ? (
                                <Button variant="outline" className="w-full" onClick={cancelAll}>
                                    Cancel all
                                </Button>
                            ) : (
                                canRun && (
                                    <Button className="w-full" onClick={start} disabled={widthMissing || !modelReady}>
                                        {runLabel}
                                    </Button>
                                )
                            )}
                            {!modelReady && !isBusy && (
                                <p className="text-xs text-gray-600">
                                    Download the {model.label} model above to upscale. It stays on this device and works
                                    offline
                                </p>
                            )}
                            {!isDefault && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-11"
                                    onClick={resetSettings}
                                    disabled={isBusy}
                                >
                                    <ArrowCounterClockwise className="mr-1.5 size-4" weight="bold" aria-hidden />
                                    Reset to defaults
                                </Button>
                            )}
                        </div>
                    </section>

                    <section className="space-y-4 lg:col-span-2 lg:row-start-1" aria-labelledby="upscaler-result">
                        <StepHeading step={3}>
                            <span id="upscaler-result">Compare and download</span>
                        </StepHeading>

                        <AnimatePresence initial={false}>
                            {activity && (
                                <motion.div
                                    key="activity"
                                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={reduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0 }}
                                    transition={{ duration: 0.18, ease: 'easeOut' }}
                                >
                                    <ActivityLine activity={activity} onCancel={cancelAll} />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {result ? (
                            <div className="panel space-y-4 p-4 sm:p-5">
                                <CompareView
                                    beforeAlt="Before: the original, enlarged by the browser"
                                    afterAlt="After: upscaled"
                                    before={result.sourceUrl}
                                    after={result.url}
                                    width={result.width}
                                    height={result.height}
                                    zoom={zoom}
                                />
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0 space-y-0.5">
                                        <p className="truncate text-sm font-medium text-ink" title={result.name}>
                                            {result.name}
                                        </p>
                                        <p className="font-mono text-xs text-gray-600">
                                            {result.width} × {result.height} px · {fileSize(result.blob.size)} ·{' '}
                                            {seconds(result.seconds)} on the {deviceName(result.device)}
                                        </p>
                                        {result.key !== settingsKey(settings) && (
                                            <p className="text-xs text-gray-600">
                                                Made with earlier settings. Apply to update it
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-11"
                                            aria-pressed={zoom === 'actual'}
                                            onClick={() => setZoom((z) => (z === 'fit' ? 'actual' : 'fit'))}
                                        >
                                            {zoom === 'fit' ? 'View at 100%' : 'Fit to frame'}
                                        </Button>
                                        <Button onClick={() => save(result.blob, result.name)}>
                                            <DownloadSimple className="mr-1.5 size-4" weight="bold" aria-hidden />
                                            Download
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            !activity && (
                                <EmptyState className="panel">
                                    {widthMissing
                                        ? 'Type a width in pixels to continue'
                                        : !canRun
                                          ? 'Nothing to compare yet. The list below says what happened'
                                          : modelReady
                                            ? 'Your images start as soon as they are added'
                                            : `Download the model, then press ${runLabel}`}
                                </EmptyState>
                            )
                        )}

                        <BatchList
                            items={items}
                            renderDone={({ id, result: output }) =>
                                output && (
                                    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono text-xs text-gray-600">
                                            {output.width} × {output.height} · {fileSize(output.blob.size)}
                                        </span>
                                        <span className="flex gap-2">
                                            {selected?.id !== id && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-11"
                                                    onClick={() => setSelectedId(id)}
                                                >
                                                    Compare
                                                </Button>
                                            )}
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-11"
                                                aria-label={`Download ${output.name}`}
                                                onClick={() => save(output.blob, output.name)}
                                            >
                                                Download
                                            </Button>
                                        </span>
                                    </div>
                                )
                            }
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                            onClear={clear}
                            onDownloadAll={downloadEvery}
                        />
                    </section>
                </div>
            )}
        </div>
    );
}
