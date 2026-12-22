'use client';

import { useCallback, useId, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { BatchList } from '@/components/tools/batch-list';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ImageUpscalerScene } from './image-upscaler-scene';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { DownloadRows } from '@/components/tools/download-rows';
import { downloadAll, save } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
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
        <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-[0.9375rem] text-ink">
                    {download ? (
                        <>
                            Loading the model{' '}
                            <span className="text-gray-600">
                                {megabytes(download.loaded)} of {megabytes(download.total)}
                            </span>
                        </>
                    ) : tiles ? (
                        <>
                            Upscaling <span className="font-medium">{activity.fileName}</span>{' '}
                            <span className="text-gray-600">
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
                <button type="button" className="btn-secondary" onClick={onCancel}>
                    Cancel all
                </button>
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
            {activity.note && <p className="text-[0.9375rem] text-gray-600">{activity.note}</p>}
        </div>
    );
}

/** The picture that is waiting for its turn, so the sheet is never without it. */
function Waiting({ file }: { file: File }) {
    const attach = useCallback(
        (node: HTMLDivElement | null) => {
            if (!node) return;
            const url = URL.createObjectURL(file);
            node.style.backgroundImage = `url("${url}")`;
            return () => URL.revokeObjectURL(url);
        },
        [file],
    );
    return (
        <div ref={attach} role="img" aria-label={file.name} className="h-[28rem] bg-contain bg-center bg-no-repeat" />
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
    const dropzone = useDropzone({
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

    const zone = { ...dropzone, isDragActive: dragging };
    const dropTarget =
        items.length > 0 ? (
            <AddFiles dropzone={zone} label="Add more images" drive={{ onFiles: addImages }} />
        ) : (
            <StartSheet
                dropzone={zone}
                title="Drop images here"
                hint="PNG, JPEG, WebP or AVIF. As many as you like; they stay on this device"
                action="Choose images"
                scene={<ImageUpscalerScene />}
                onFiles={addImages}
                sample={{ label: 'Try a NASA photo', files: ['photo'] }}
            />
        );

    return (
        <div className="w-full space-y-6">
            {items.length === 0 && dropTarget}

            {items.length > 0 && (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="min-w-0 space-y-6 min-[54rem]:col-start-2 min-[54rem]:row-start-1">
                        <h2 className="text-xl font-semibold text-ink">Settings</h2>
                        <fieldset disabled={isBusy} className="space-y-6 disabled:opacity-60">
                            <legend className="sr-only">Upscale settings</legend>

                            <fieldset className="space-y-2">
                                <legend className="mb-2 text-[0.9375rem] font-medium text-ink">Model</legend>
                                {(Object.keys(UPSCALE_MODELS) as UpscaleModelId[]).map((id) => {
                                    const option = UPSCALE_MODELS[id];
                                    return (
                                        <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                                            <input
                                                type="radio"
                                                name="upscale-model"
                                                className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                                                checked={settings.model === id}
                                                onChange={() => update({ model: id })}
                                            />
                                            <span className="min-w-0">
                                                <span className="block font-medium text-ink">{option.label}</span>
                                                <span className="block text-[0.9375rem] text-gray-600">
                                                    {option.hint}
                                                </span>
                                            </span>
                                        </label>
                                    );
                                })}
                                <DownloadRows ids={[`upscale-${settings.model}`]} compact className="pt-2" />
                            </fieldset>

                            <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                                <Choices
                                    showLegend
                                    legend="Size"
                                    name="upscale-size"
                                    options={SIZE_OPTIONS.map(([value, label]) => ({ value, label }))}
                                    value={settings.size}
                                    onChange={(size) => update({ size })}
                                />
                                {settings.size === 'width' && (
                                    <div className="space-y-1">
                                        <label htmlFor={widthId} className="text-[0.9375rem] text-gray-600">
                                            Width in pixels
                                        </label>
                                        <input
                                            className="field"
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
                                        <p className="text-[0.9375rem] text-gray-600">
                                            Height follows the picture. An image stops at 4× its own width, and one
                                            already wider is cleaned up at its own size
                                        </p>
                                    </div>
                                )}
                            </div>

                            {model.denoise && (
                                <div className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                                    <div className="flex items-baseline justify-between">
                                        <span id={denoiseId} className="font-medium text-ink">
                                            Noise cleanup
                                        </span>
                                        <span className="text-gray-600">{Math.round(settings.denoise * 100)}%</span>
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
                                    <p className="text-[0.9375rem] text-gray-600">
                                        Raise it for grainy or noisy photos. Lower keeps skin and fine texture as they
                                        were
                                    </p>
                                </div>
                            )}

                            <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                                <Choices
                                    showLegend
                                    legend="Save as"
                                    name="upscale-format"
                                    options={FORMAT_OPTIONS.map(([value, label]) => ({ value, label }))}
                                    value={settings.format}
                                    onChange={(format) => update({ format })}
                                />
                                {settings.format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                                {settings.format !== 'image/png' && (
                                    <div className="space-y-2">
                                        <div className="flex items-baseline justify-between">
                                            <span id={qualityId} className="font-medium text-ink">
                                                Quality
                                            </span>
                                            <span className="text-gray-600">{Math.round(settings.quality * 100)}%</span>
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

                        <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                            {isBusy ? (
                                <button type="button" className="btn-secondary" onClick={cancelAll}>
                                    Cancel all
                                </button>
                            ) : (
                                canRun && (
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        onClick={start}
                                        disabled={widthMissing || !modelReady}
                                    >
                                        {runLabel}
                                    </button>
                                )
                            )}
                            {!isDefault && (
                                <button type="button" className="link-action" onClick={resetSettings} disabled={isBusy}>
                                    Reset to defaults
                                </button>
                            )}
                        </div>
                    </section>

                    <section
                        className="min-w-0 space-y-4 min-[54rem]:col-start-1 min-[54rem]:row-start-1"
                        aria-labelledby="upscaler-result"
                    >
                        <h2 id="upscaler-result" className="text-xl font-semibold text-ink">
                            Compare and download
                        </h2>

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

                        {!result && <Waiting file={items[0].file} />}

                        {result ? (
                            <div className="space-y-4">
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
                                        <p
                                            className="truncate text-[0.9375rem] font-medium text-ink"
                                            title={result.name}
                                        >
                                            {result.name}
                                        </p>
                                        <p className="text-gray-600">
                                            {result.width} × {result.height} px · {fileSize(result.blob.size)} ·{' '}
                                            {seconds(result.seconds)} on the {deviceName(result.device)}
                                        </p>
                                        {result.key !== settingsKey(settings) && (
                                            <p className="text-[0.9375rem] text-gray-600">
                                                Made with earlier settings. Apply to update it
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            aria-pressed={zoom === 'actual'}
                                            onClick={() => setZoom((z) => (z === 'fit' ? 'actual' : 'fit'))}
                                        >
                                            {zoom === 'fit' ? 'View at 100%' : 'Fit to frame'}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-primary"
                                            onClick={() => save(result.blob, result.name)}
                                        >
                                            <DownloadSimple className="size-4" weight="bold" aria-hidden />
                                            Download
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            !activity && (
                                <p className="py-6 text-lg text-gray-700">
                                    {widthMissing
                                        ? 'Type a width in pixels to continue'
                                        : !canRun
                                          ? 'Nothing to compare yet. The list below says what happened'
                                          : modelReady
                                            ? 'Your images start as soon as they are added'
                                            : `Download the model, then press ${runLabel}`}
                                </p>
                            )
                        )}

                        {items.length > 0 && dropTarget}

                        <BatchList
                            items={items}
                            renderDone={({ id, result: output }) =>
                                output && (
                                    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
                                        <span className="text-gray-600">
                                            {output.width} × {output.height} · {fileSize(output.blob.size)}
                                        </span>
                                        <span className="flex gap-2">
                                            {selected?.id !== id && (
                                                <button
                                                    type="button"
                                                    className="btn-secondary"
                                                    onClick={() => setSelectedId(id)}
                                                >
                                                    Compare
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="btn-secondary"
                                                aria-label={`Download ${output.name}`}
                                                onClick={() => save(output.blob, output.name)}
                                            >
                                                Download
                                            </button>
                                        </span>
                                    </div>
                                )
                            }
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                            onDownloadAll={downloadEvery}
                        />
                    </section>
                </div>
            )}
        </div>
    );
}
