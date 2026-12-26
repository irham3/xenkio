'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { cn } from '@/lib/utils';
import { ColorizePhotoScene } from './colorize-photo-scene';
import { useCallback, useId, useState } from 'react';
import Image from 'next/image';
import { DownloadSimple, Palette } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { save } from '@/lib/batch-download';
import type { OutputFormat } from '@/lib/canvas-image';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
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
            <p className="text-[0.9375rem] text-gray-600">
                Each model guesses the colours its own way. For a second version to choose from, pick another model
                above and add colour again; every version stays here.
            </p>
        );
    }
    return (
        <fieldset className="space-y-1.5" disabled={disabled}>
            <legend className="mb-1 font-medium text-ink">Version</legend>
            <div className="flex flex-wrap gap-2">
                {made.map((id) => (
                    <label
                        key={id}
                        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md p-1.5 pr-3 transition-colors hover:bg-washi-deep has-checked:bg-marker has-checked:text-[#0a1a2a] has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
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
                        <span className="font-medium text-ink">{COLOR_MODELS[id].label}</span>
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
        <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-[0.9375rem] text-ink">
                    {loading ? (
                        <>
                            Loading the model{' '}
                            <span className="text-gray-600">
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
                <button type="button" className="btn-secondary" onClick={onCancel}>
                    Cancel
                </button>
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
            {note && <p className="text-[0.9375rem] text-gray-600">{note}</p>}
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
    const dropzone = useDropzone({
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
            {!source ? (
                <section className="space-y-4" aria-label="Image">
                    <StartSheet
                        dropzone={{ ...dropzone, isDragActive: dragging }}
                        title="Drop a black and white photo"
                        hint="PNG, JPEG, WebP or AVIF, up to 40 megapixels. Use pictures you have the right to edit; they stay on this device"
                        action="Choose a photo"
                        scene={<ColorizePhotoScene />}
                        onFiles={addFiles}
                    />
                    {tool.error && !source && (
                        <p role="alert" className="text-[0.9375rem] text-error-600">
                            {tool.error}
                        </p>
                    )}
                </section>
            ) : (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="tool-stage min-w-0 space-y-4" aria-label="Image">
                        {source && result ? (
                            <>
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
                                    <p className="text-gray-600 tabular-nums">
                                        {COLOR_MODELS[result.model].label} model, {seconds(result.seconds)} on the{' '}
                                        {deviceName(result.device)}
                                    </p>
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        aria-pressed={zoom === 'actual'}
                                        onClick={() => setZoom((z) => (z === 'fit' ? 'actual' : 'fit'))}
                                    >
                                        {zoom === 'fit' ? 'View at 100%' : 'Fit to frame'}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <Image
                                src={source.url}
                                alt="The picture you chose"
                                width={source.width}
                                height={source.height}
                                unoptimized
                                className="mx-auto h-auto max-h-[70vh] w-auto max-w-full object-contain"
                            />
                        )}
                        <AddFiles dropzone={{ ...dropzone, isDragActive: dragging }} label="Choose another image" />
                    </section>
                    <div className="tool-side min-w-0 space-y-5">
                        <h2 className="text-xl font-semibold text-ink">Model</h2>
                        <fieldset className="space-y-1.5" disabled={busy}>
                            <legend className="mb-1 font-medium text-ink">Choose one</legend>
                            <div className="space-y-1">
                                {COLOR_CHOICES.map((id) => (
                                    <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                                        <input
                                            type="radio"
                                            name="colorize-model"
                                            checked={tool.model === id}
                                            onChange={() => tool.setModel(id)}
                                            className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                                        />
                                        <span className="min-w-0">
                                            <span className="block font-medium text-ink">{COLOR_MODELS[id].label}</span>
                                            <span className="block text-[0.9375rem] text-gray-600">
                                                {COLOR_MODELS[id].hint}
                                            </span>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <DownloadRows
                            ids={[COLOR_MODELS[tool.model].downloadId]}
                            compact
                            className="border-t border-dashed border-gray-200 pt-4"
                        />
                        <p className="text-[0.9375rem] text-gray-600">
                            A photo that already has colour works too: its colours are replaced with new ones.
                        </p>

                        {activity && <ActivityLine activity={activity} onCancel={tool.cancel} />}
                        {tool.error && (
                            <p role="alert" className="text-[0.9375rem] text-error-600">
                                {tool.error}
                            </p>
                        )}
                        <div className={cn('flex flex-wrap items-center gap-3', !result && 'tool-action')}>
                            <button
                                type="button"
                                className={result ? 'btn-secondary' : 'btn-primary'}
                                disabled={busy || tool.tinting || !tool.modelReady}
                                onClick={() => void tool.colorize()}
                            >
                                <Palette weight="bold" aria-hidden />
                                Add colour
                            </button>
                            <span className="text-gray-600 tabular-nums">
                                {source.width} × {source.height} px
                            </span>
                        </div>
                        {result && (
                            // No box of its own, so Download can stay in view over the whole panel
                            <div className="contents space-y-5">
                                <div className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                                    <div className="flex items-baseline justify-between">
                                        <span id={strengthId} className="font-medium text-ink">
                                            Colour strength
                                        </span>
                                        <span className="text-gray-600">{Math.round(shownStrength * 100)}%</span>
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
                                    <p className="text-[0.9375rem] text-gray-600">
                                        Below 100% the colours fade like an old print; above it they get bolder.
                                        {tool.tinting && ' Updating…'}
                                    </p>
                                </div>
                                <p className="text-[0.9375rem] text-gray-600">
                                    The colours are a guess from patterns the model learned, not a record of what was
                                    there. A coat, a car or a flag may well have been another colour. Say the picture
                                    was coloured when you share it, and keep the original.
                                </p>
                                <Choices
                                    showLegend
                                    legend="Format"
                                    name="colorize-format"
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
                                        disabled={busy || saving || tool.tinting}
                                        onClick={() => void download()}
                                    >
                                        <DownloadSimple weight="bold" aria-hidden />
                                        {saving ? 'Saving' : 'Download'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
