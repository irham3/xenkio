'use client';

import { useCallback, useId, useState } from 'react';
import Image from 'next/image';
import { DownloadSimple, Palette, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choice, DriveLinkImport } from '@/components/shared';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { save } from '@/lib/batch-download';
import type { OutputFormat } from '@/lib/canvas-image';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { COLOR_CHOICES, COLOR_MODELS, MAX_STRENGTH } from '../constants';
import { useColorizePhoto, type Activity, type Versions } from '../hooks/use-colorize-photo';
import type { ColorModelId } from '../types';

const MB = 1024 * 1024;
const megabytes = (bytes: number) => `${Math.round(bytes / MB)} MB`;
const seconds = (value: number) => (value < 10 ? `${value.toFixed(1)} s` : `${Math.round(value)} s`);
const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
const deviceName = (device: string) => (device === 'webgpu' ? 'graphics card' : 'processor');
const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/jpeg', 'JPEG'],
    ['image/webp', 'WebP'],
];

/** Each model's take on the picture, to pick from; with one, a hint that another model gives a second take. */
function VersionPicker({
    versions,
    shown,
    disabled,
    onShow,
}: {
    versions: Versions;
    shown: ColorModelId;
    disabled: boolean;
    onShow: (version: ColorModelId) => void;
}) {
    const made = COLOR_CHOICES.filter((id) => versions[id]);
    if (made.length < 2) {
        return (
            <p className="text-sm text-gray-600">
                Each model guesses the colours its own way. For a second version to choose from, pick another model
                above and add colour again; every version stays here.
            </p>
        );
    }
    return (
        <fieldset className="space-y-1.5" disabled={disabled}>
            <legend className="text-sm font-medium text-ink">Version</legend>
            <div className="flex flex-wrap gap-2">
                {made.map((id) => (
                    <label
                        key={id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 p-1.5 pr-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                    >
                        <input
                            type="radio"
                            name="colorize-version"
                            className="sr-only"
                            checked={shown === id}
                            onChange={() => onShow(id)}
                        />
                        <span className="relative size-12 overflow-hidden rounded">
                            <Image src={versions[id]?.url ?? ''} alt="" fill unoptimized className="object-cover" />
                        </span>
                        <span className="text-sm font-medium text-ink">{COLOR_MODELS[id].label}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const { download, device, note } = activity;
    const loading = download && download.loaded < download.total;
    return (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-sm text-ink">
                    {loading ? (
                        <>
                            Loading the model{' '}
                            <span className="font-mono text-xs text-gray-600">
                                {megabytes(download.loaded)} of {megabytes(download.total)}
                            </span>
                        </>
                    ) : device ? (
                        <>
                            Adding colour <span className="text-gray-600">on the {deviceName(device)}</span>
                        </>
                    ) : (
                        'Starting the model'
                    )}
                </p>
                <Button size="sm" variant="outline" className="h-11" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
            {loading && (
                <Progress
                    value={(download.loaded / download.total) * 100}
                    className="h-2"
                    role="progressbar"
                    aria-label="Download progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round((download.loaded / download.total) * 100)}
                />
            )}
            {note && <p className="text-xs text-gray-600">{note}</p>}
        </div>
    );
}

export function ColorizePhoto() {
    const tool = useColorizePhoto();
    const { source, activity, result, unsaved } = tool;
    const busy = Boolean(activity);
    const qualityId = useId();
    const strengthId = useId();
    const [zoom, setZoom] = useState<'fit' | 'actual'>('fit');
    const [format, setFormat] = useState<OutputFormat>('image/png');
    const [quality, setQuality] = useState(0.9);
    const [dragged, setDragged] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);

    useLeaveGuard(busy, tool.cancel);
    useLeaveGuard(unsaved && !busy, undefined, {
        title: 'Leave without downloading?',
        description: 'The coloured picture has not been downloaded yet and will be lost.',
        leave: 'Leave',
        stay: 'Stay',
    });

    const { load } = tool;
    const addFiles = useCallback(
        (files: File[]) => {
            const file = files.find(isImage);
            if (!file) {
                toast.error('Choose an image: PNG, JPEG, WebP, AVIF, GIF or BMP.');
                return;
            }
            if (unsaved && !window.confirm('Replace the picture? The coloured one has not been downloaded.')) return;
            void load(file);
        },
        [load, unsaved],
    );
    const dragging = useWindowDrop(addFiles, true);
    const { getRootProps, getInputProps } = useDropzone({
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        accept: { 'image/*': [] },
    });

    const download = async () => {
        setSaving(true);
        try {
            const file = await tool.exportImage(format, quality);
            save(file.blob, file.name);
            tool.markSaved();
        } catch (problem) {
            toast.error(problem instanceof Error ? problem.message : 'The file could not be saved.');
        } finally {
            setSaving(false);
        }
    };

    const shownStrength = dragged ?? tool.strength;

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
                              : 'Drop a black and white photo anywhere on this page, or click to choose'}
                    </p>
                    {!source && (
                        <p className="text-sm text-gray-600">
                            PNG, JPEG, WebP or AVIF, up to 40 megapixels. Use pictures you have the right to edit; they
                            stay on this device
                        </p>
                    )}
                </div>
                <DriveLinkImport onFile={(file) => addFiles([file])} />
                {tool.error && !source && (
                    <p role="alert" className="text-sm text-red-700">
                        {tool.error}
                    </p>
                )}
            </section>

            {source && (
                <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                    <StepHeading step={2}>Model</StepHeading>
                    <fieldset className="space-y-1.5" disabled={busy}>
                        <legend className="text-sm font-medium text-ink">Choose one</legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {COLOR_CHOICES.map((id) => (
                                <label
                                    key={id}
                                    className="block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                >
                                    <input
                                        type="radio"
                                        name="colorize-model"
                                        className="sr-only"
                                        checked={tool.model === id}
                                        onChange={() => tool.setModel(id)}
                                    />
                                    <span className="block text-sm font-medium text-ink">{COLOR_MODELS[id].label}</span>
                                    <span className="mt-0.5 block text-xs text-gray-600">{COLOR_MODELS[id].hint}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <DownloadRows
                        ids={[COLOR_MODELS[tool.model].downloadId]}
                        compact
                        className="border-t border-dashed border-gray-200 pt-4"
                    />
                    <p className="text-sm text-gray-600">
                        A photo that already has colour works too: its colours are replaced with new ones.
                    </p>

                    {activity && <ActivityLine activity={activity} onCancel={tool.cancel} />}
                    {tool.error && (
                        <p role="alert" className="text-sm text-red-700">
                            {tool.error}
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            className="h-12 px-8"
                            disabled={busy || tool.tinting || !tool.modelReady}
                            onClick={() => void tool.colorize()}
                        >
                            <Palette weight="bold" aria-hidden />
                            Add colour
                        </Button>
                        {!tool.modelReady && (
                            <p className="text-sm text-gray-600">
                                Download the model above first. It is saved for offline use.
                            </p>
                        )}
                        <span className="font-mono text-xs text-gray-600 tabular-nums">
                            {source.width} × {source.height} px
                        </span>
                    </div>
                </section>
            )}

            {source && result && (
                <section className="panel space-y-5 p-4 sm:p-6">
                    <StepHeading step={3}>Check and download</StepHeading>
                    <VersionPicker
                        versions={tool.versions}
                        shown={result.model}
                        disabled={busy || tool.tinting}
                        onShow={(version) => void tool.showVersion(version)}
                    />
                    <CompareView
                        before={source.url}
                        after={result.url}
                        width={source.width}
                        height={source.height}
                        zoom={zoom}
                        beforeAlt="Before: the original picture"
                        afterAlt="After: the coloured picture"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="font-mono text-xs text-gray-600 tabular-nums">
                            {COLOR_MODELS[result.model].label} model, {seconds(result.seconds)} on the{' '}
                            {deviceName(result.device)}
                        </p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-11"
                            aria-pressed={zoom === 'actual'}
                            onClick={() => setZoom((z) => (z === 'fit' ? 'actual' : 'fit'))}
                        >
                            {zoom === 'fit' ? 'View at 100%' : 'Fit to frame'}
                        </Button>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-baseline justify-between">
                            <span id={strengthId} className="text-sm font-medium text-ink">
                                Colour strength
                            </span>
                            <span className="font-mono text-xs text-gray-600">{Math.round(shownStrength * 100)}%</span>
                        </div>
                        <Slider
                            aria-labelledby={strengthId}
                            className="py-3"
                            min={0}
                            max={MAX_STRENGTH}
                            step={0.05}
                            disabled={busy}
                            value={[shownStrength]}
                            onValueChange={([value]) => setDragged(value)}
                            onValueCommit={([value]) => {
                                setDragged(null);
                                void tool.setStrength(value);
                            }}
                        />
                        <p className="text-xs text-gray-600">
                            Below 100% the colours fade like an old print; above it they get bolder.
                            {tool.tinting && ' Updating…'}
                        </p>
                    </div>
                    <p className="text-sm text-gray-600">
                        The colours are a guess from patterns the model learned, not a record of what was there. A coat,
                        a car or a flag may well have been another colour. Say the picture was coloured when you share
                        it, and keep the original.
                    </p>
                    <Choice
                        legend="Format"
                        name="colorize-format"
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
                        <Button
                            className="h-12 px-8"
                            disabled={busy || saving || tool.tinting}
                            onClick={() => void download()}
                        >
                            <DownloadSimple weight="bold" aria-hidden />
                            {saving ? 'Saving' : 'Download'}
                        </Button>
                    </div>
                </section>
            )}
        </div>
    );
}
