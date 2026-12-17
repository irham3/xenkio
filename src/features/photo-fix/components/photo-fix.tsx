'use client';

import { useCallback, useId, useState } from 'react';
import { DownloadSimple, MagicWand, UploadSimple } from '@phosphor-icons/react/dist/ssr';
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
                    ) : !fix ? (
                        'Starting the model'
                    ) : (
                        <>
                            {WORKING[fix]}
                            {stages > 1 && `, step ${stage} of ${stages}`}{' '}
                            <span className="font-mono text-xs text-gray-600">{Math.round(done * 100)}%</span>
                            {device && (
                                <span className="text-gray-600">
                                    {' '}
                                    on the {device === 'webgpu' ? 'graphics card' : 'processor'}
                                </span>
                            )}
                        </>
                    )}
                </p>
                <Button size="sm" variant="outline" className="h-11" onClick={onCancel}>
                    Cancel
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
            {note && <p className="text-xs text-gray-600">{note}</p>}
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

    const chosen = FIX_ORDER.filter((fix) => fixes.includes(fix));
    const shownAmount = mixing ?? tool.amount;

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
                              : 'Drop an image anywhere on this page, or click to choose'}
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
                    <StepHeading step={2}>What to fix</StepHeading>
                    <fieldset className="space-y-1.5" disabled={busy}>
                        <legend className="text-sm font-medium text-ink">Choose one or both</legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {FIX_CHOICES.map((id) => (
                                <label
                                    key={id}
                                    className="block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                >
                                    <input
                                        type="checkbox"
                                        className="sr-only"
                                        checked={fixes.includes(id)}
                                        onChange={() => tool.toggle(id)}
                                    />
                                    <span className="block text-sm font-medium text-ink">{FIXES[id].label}</span>
                                    <span className="mt-0.5 block text-xs text-gray-600">{FIXES[id].hint}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    {chosen.length > 1 && (
                        <p className="text-sm text-gray-600">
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
                        <p role="alert" className="text-sm text-red-700">
                            {tool.error}
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            className="h-12 px-8"
                            disabled={chosen.length === 0 || busy || !tool.modelsReady}
                            onClick={() => void tool.fix()}
                        >
                            <MagicWand weight="bold" aria-hidden />
                            Fix photo
                        </Button>
                        {chosen.length > 0 && !tool.modelsReady && (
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

            {source && result && tool.shown && (
                <section className="panel space-y-5 p-4 sm:p-6">
                    <StepHeading step={3}>Check and download</StepHeading>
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
                        <p className="font-mono text-xs text-gray-600 tabular-nums">
                            {result.fixes.map((id) => FIXES[id].label.toLowerCase()).join(' and ')} fixed in{' '}
                            {seconds(result.seconds)} on the{' '}
                            {result.device === 'webgpu' ? 'graphics card' : 'processor'}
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
                            <span id={amountId} className="text-sm font-medium text-ink">
                                Amount of fix
                            </span>
                            <span className="font-mono text-xs text-gray-600">{Math.round(shownAmount * 100)}%</span>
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
                        <p className="text-xs text-gray-600">
                            Lower it to keep some of the original grain or sharpness if the result looks too smooth or
                            too crisp.
                        </p>
                    </div>
                    <p className="text-sm text-gray-600">
                        The detail the model adds is estimated, not recovered. Check faces, text and numbers before you
                        rely on them, and do not present a fixed picture as an unedited record, for example in news or
                        evidence.
                    </p>
                    <Choice
                        legend="Format"
                        name="photo-fix-format"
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
                        <Button className="h-12 px-8" disabled={busy || saving} onClick={() => void download()}>
                            <DownloadSimple weight="bold" aria-hidden />
                            {saving ? 'Saving' : 'Download'}
                        </Button>
                    </div>
                </section>
            )}
        </div>
    );
}
