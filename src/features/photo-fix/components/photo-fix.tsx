'use client';

import Image from 'next/image';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { cn } from '@/lib/utils';
import { PhotoFixScene } from './photo-fix-scene';
import { useCallback, useId, useState } from 'react';
import { DownloadSimple, MagicWand } from '@phosphor-icons/react/dist/ssr';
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
import { FIX_CHOICES, FIX_ORDER, FIXES } from '../constants';
import type { FixId } from '../types';
import { usePhotoFix, type Activity } from '../hooks/use-photo-fix';

const MB = 1024 * 1024;
const megabytes = (bytes: number) => `${Math.round(bytes / MB)} MB`;
const seconds = (value: number) => (value < 10 ? `${value.toFixed(1)} s` : `${Math.round(value)} s`);
const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/jpeg', 'JPEG'],
    ['image/webp', 'WebP'],
];
const WORKING: Record<FixId, string> = {
    denoise: 'Removing noise',
    deblur: 'Sharpening blur',
};

function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const { download, fix, stage, stages, done, device, note } = activity;
    const loading = download && download.loaded < download.total;
    const percent = loading ? (download.loaded / download.total) * 100 : done * 100;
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
                    ) : !fix ? (
                        'Starting the model'
                    ) : (
                        <>
                            {WORKING[fix]}
                            {stages > 1 && `, step ${stage} of ${stages}`}{' '}
                            <span className="text-gray-600">{Math.round(done * 100)}%</span>
                            {device && (
                                <span className="text-gray-600">
                                    {' '}
                                    on the {device === 'webgpu' ? 'graphics card' : 'processor'}
                                </span>
                            )}
                        </>
                    )}
                </p>
                <button type="button" className="btn-secondary" onClick={onCancel}>
                    Cancel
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
            {note && <p className="text-[0.9375rem] text-gray-600">{note}</p>}
        </div>
    );
}

export function PhotoFix() {
    const tool = usePhotoFix();
    const { source, activity, result, fixes, unsaved } = tool;
    const busy = Boolean(activity);
    const qualityId = useId();
    const amountId = useId();
    const [zoom, setZoom] = useState<'fit' | 'actual'>('fit');
    const [format, setFormat] = useState<OutputFormat>('image/png');
    const [quality, setQuality] = useState(0.9);
    const [mixing, setMixing] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);

    useLeaveGuard(busy, tool.cancel);
    useLeaveGuard(unsaved && !busy, undefined, {
        title: 'Leave without downloading?',
        description: 'The fixed picture has not been downloaded yet and will be lost.',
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
            if (unsaved && !window.confirm('Replace the picture? The fixed one has not been downloaded.')) return;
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

    const chosen = FIX_ORDER.filter((fix) => fixes.includes(fix));
    const shownAmount = mixing ?? tool.amount;

    return (
        <div className="w-full space-y-6">
            {!source ? (
                <section className="space-y-4" aria-label="Image">
                    <StartSheet
                        dropzone={{ ...dropzone, isDragActive: dragging }}
                        title="Drop a photo here"
                        hint="PNG, JPEG, WebP or AVIF, up to 40 megapixels. Use pictures you have the right to edit; they stay on this device"
                        action="Choose a photo"
                        scene={<PhotoFixScene />}
                        onFiles={addFiles}
                        sample={{ label: 'Try a NASA photo', files: ['photo'] }}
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
                        {source && result && tool.shown ? (
                            <>
                                <CompareView
                                    before={source.url}
                                    after={tool.shown.url}
                                    width={source.width}
                                    height={source.height}
                                    zoom={zoom}
                                    beforeAlt="Before: the original picture"
                                    afterAlt="After: the fixed picture"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-gray-600 tabular-nums">
                                        {result.fixes.map((id) => FIXES[id].label.toLowerCase()).join(' and ')} fixed in{' '}
                                        {seconds(result.seconds)} on the{' '}
                                        {result.device === 'webgpu' ? 'graphics card' : 'processor'}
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
                        <h2 className="text-xl font-semibold text-ink">What to fix</h2>
                        <fieldset className="space-y-1.5" disabled={busy}>
                            <legend className="mb-1 font-medium text-ink">Choose one or both</legend>
                            <div className="space-y-1">
                                {FIX_CHOICES.map((id) => (
                                    <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                                        <input
                                            type="checkbox"

                                            checked={fixes.includes(id)}
                                            onChange={() => tool.toggle(id)}
                                            className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                                        />
                                        <span className="min-w-0">
                                            <span className="block font-medium text-ink">{FIXES[id].label}</span>
                                            <span className="block text-[0.9375rem] text-gray-600">
                                                {FIXES[id].hint}
                                            </span>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        {chosen.length > 1 && (
                            <p className="text-[0.9375rem] text-gray-600">
                                Both run one after the other, noise first, so the picture is read twice and takes about
                                twice as long.
                            </p>
                        )}
                        {chosen.length > 0 && (
                            <DownloadRows
                                ids={chosen.map((id) => FIXES[id].downloadId)}
                                compact
                                className="border-t border-dashed border-gray-200 pt-4"
                            />
                        )}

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
                                disabled={chosen.length === 0 || busy || !tool.modelsReady}
                                onClick={() => void tool.fix()}
                            >
                                <MagicWand weight="bold" aria-hidden />
                                Fix photo
                            </button>
                            <span className="text-gray-600 tabular-nums">
                                {source.width} × {source.height} px
                            </span>
                        </div>
                        {result && tool.shown && (
                            // No box of its own, so Download can stay in view over the whole panel
                            <div className="contents space-y-5">
                                <div className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                                    <div className="flex items-baseline justify-between">
                                        <span id={amountId} className="font-medium text-ink">
                                            Amount of fix
                                        </span>
                                        <span className="text-gray-600">{Math.round(shownAmount * 100)}%</span>
                                    </div>
                                    <Slider
                                        aria-labelledby={amountId}
                                        className="py-3"
                                        min={0}
                                        max={1}
                                        step={0.05}
                                        value={[shownAmount]}
                                        onValueChange={([value]) => setMixing(value)}
                                        onValueCommit={([value]) => {
                                            tool.setAmount(value);
                                            setMixing(null);
                                        }}
                                    />
                                    <p className="text-[0.9375rem] text-gray-600">
                                        Lower it to keep some of the original grain or sharpness if the result looks too
                                        smooth or too crisp.
                                    </p>
                                </div>
                                <p className="text-[0.9375rem] text-gray-600">
                                    The detail the model adds is estimated, not recovered. Check faces, text and numbers
                                    before you rely on them, and do not present a fixed picture as an unedited record,
                                    for example in news or evidence.
                                </p>
                                <Choices
                                    showLegend
                                    legend="Format"
                                    name="photo-fix-format"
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
                                        disabled={busy || saving}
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
