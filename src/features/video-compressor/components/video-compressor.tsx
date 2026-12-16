'use client';

import { useCallback, useId, useMemo, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { DownloadSimple, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { BatchList } from '@/components/tools/batch-list';
import { DriveLinkImport } from '@/components/shared';
import { downloadAll } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useVideoCompressor } from '../hooks/use-video-compressor';
import { useSourceInfo } from '../hooks/use-source-info';
import { useWakeLock } from '../hooks/use-wake-lock';
import { CompressionSettings, CompressionResult } from '../types';
import { DEFAULT_SETTINGS, DISK_RESULT_BYTES, RESOLUTION_OPTIONS, SIZE_PRESETS } from '../constants';
import { mayNeedDisk } from '../lib/compress';
import { planOutput } from '../lib/plan';
import { driveStub, isDriveStub } from '../lib/inputs';
import { canSaveToDisk } from '../lib/save-picker';
import { StepHeading } from '@/components/tools/step-heading';
import { PreviewDialog, VideoCompare } from '@/components/tools/media-preview';

const MB = 1024 * 1024;

function formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatTime(ms: number): string {
    const seconds = Math.round(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}m ${sec}s`;
}

/** What a finished file shows: how much it shrank, how long it took and the way to get it. */
function DoneSummary({ result, file }: { result: CompressionResult; file: File }) {
    const original = file.size;
    const saved = Math.round(((original - result.size) / original) * 100);
    const notSmaller = result.size >= original;
    const save = () => {
        if (result.blob) void downloadAll([{ name: result.fileName, blob: result.blob }], result.fileName);
    };
    return (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
            <div className="min-w-0 flex-1 basis-40 space-y-0.5">
                <p className="text-xs text-ink">
                    {formatSize(original)} to {formatSize(result.size)}
                    {notSmaller ? (
                        <span className="ml-1 text-amber-700">not smaller than the original</span>
                    ) : (
                        <span className="ml-1 text-success-700">
                            {saved > 0 ? `${saved}% smaller` : 'under 1% smaller'}
                        </span>
                    )}
                    <span className="ml-1 text-gray-600">in {formatTime(result.timeTaken)}</span>
                </p>
                {result.savedAs && <p className="truncate text-xs text-gray-600">Saved as {result.savedAs}</p>}
                {result.note && <p className="text-xs text-gray-600">{result.note}</p>}
            </div>
            <PreviewDialog name={file.name}>
                <VideoCompare before={isDriveStub(file) ? null : file} after={result.preview} />
            </PreviewDialog>
            {result.blob && (
                <Button size="sm" onClick={save}>
                    <DownloadSimple className="mr-1.5 h-3.5 w-3.5" weight="bold" />
                    Download
                </Button>
            )}
        </div>
    );
}

export function VideoCompressor() {
    const [settings, setSettings] = useState<CompressionSettings>(DEFAULT_SETTINGS);
    const [sizeMode, setSizeMode] = useState<'preset' | 'target'>('preset');
    const [targetText, setTargetText] = useState('');
    const targetId = useId();
    const { items, add, begin, reset, remove, retry, cancelOne, cancelAll, clear, isBusy, idleCount, done } =
        useVideoCompressor(settings);

    // The queue keeps the screen on and asks before the user leaves, until the last video is finished
    useLeaveGuard(isBusy, cancelAll);
    useWakeLock(isBusy);

    const onDrop = useCallback((files: File[]) => add(files), [add]);
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'video/*': ['.mp4', '.webm', '.mov', '.mkv', '.avi'] },
        multiple: true,
        onDropRejected: () => toast.error('Please choose MP4, WebM, MOV, MKV or AVI files.'),
    });

    /** Every change of settings makes finished results out of date, so they are dropped. */
    const change = (update: (current: CompressionSettings) => CompressionSettings) => {
        setSettings(update);
        reset();
    };

    const choosePreset = (ratio: number) => {
        setSizeMode('preset');
        change((s) => ({ ...s, ratio, targetBytes: null }));
    };

    const applyTarget = (text: string) => {
        setTargetText(text);
        const megabytes = Number(text);
        change((s) => ({ ...s, targetBytes: megabytes > 0 ? Math.round(megabytes * MB) : null }));
    };

    const chooseTarget = () => {
        setSizeMode('target');
        const smallest = Math.min(...items.map((item) => item.file.size), 100 * MB);
        applyTarget(String(Math.max(1, Math.round((smallest * settings.ratio) / MB))));
    };

    const files = useMemo(() => items.map((item) => item.file), [items]);
    const infos = useSourceInfo(files);
    const plans = files.flatMap((file) => {
        const info = infos.get(file);
        return info ? [{ info, plan: planOutput(info, settings) }] : [];
    });
    const expectedBytes = plans.reduce((sum, { plan }) => sum + plan.bytes, 0);
    const originalBytes = plans.reduce((sum, { info }) => sum + info.size, 0);
    const expectedPct = originalBytes > 0 ? Math.round((1 - expectedBytes / originalBytes) * 100) : 0;
    const only = plans.length === 1 && files.length === 1 ? plans[0].plan : null;

    const sizes = items.map((item) => item.file.size);
    const largeResults = mayNeedDisk(sizes, settings);
    const canStart = sizeMode === 'preset' || !!settings.targetBytes;

    const downloadEveryResult = () => {
        const entries = done.flatMap((item) =>
            item.result?.blob ? [{ name: item.result.fileName, blob: item.result.blob }] : [],
        );
        void downloadAll(entries, 'compressed-videos.zip');
    };

    const dropzone = (
        <div
            {...getRootProps()}
            className={cn(
                'dropzone cursor-pointer',
                items.length > 0 ? 'px-6 py-6' : 'px-6 py-14 sm:py-20',
                isDragActive && 'border-primary bg-primary-50',
            )}
        >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center justify-center text-center space-y-4">
                {items.length === 0 && <UploadSimple className="w-8 h-8 text-brand" weight="bold" />}
                <div className="space-y-1">
                    <p className="text-lg font-medium text-ink">
                        {isDragActive
                            ? 'Drop your videos here'
                            : items.length > 0
                              ? 'Add more videos'
                              : 'Drop video files or click to browse'}
                    </p>
                    {items.length === 0 && (
                        <p className="text-sm text-gray-600">
                            MP4, WebM, MOV, MKV or AVI. Any number of files, any size
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <div className="w-full space-y-6">
            <div className="space-y-4">
                {items.length > 0 && <StepHeading step={1}>Videos</StepHeading>}
                {dropzone}
                <DriveLinkImport onRemote={(remote) => add([driveStub(remote)])} />
            </div>

            {items.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="col-span-1 md:col-span-2 space-y-4">
                        {isBusy ? (
                            <Button variant="outline" size="lg" onClick={cancelAll} className="w-full">
                                Cancel all
                            </Button>
                        ) : (
                            idleCount > 0 && (
                                <Button onClick={() => void begin()} disabled={!canStart} size="lg" className="w-full">
                                    {idleCount === 1 ? 'Compress 1 video' : `Compress ${idleCount} videos`}
                                </Button>
                            )
                        )}
                        <div
                            className="rounded-xl border border-primary-100 bg-primary-50 px-5 py-3"
                            aria-live="polite"
                        >
                            {plans.length === 0 ? (
                                <p className="text-sm text-primary-700">Reading video…</p>
                            ) : (
                                <>
                                    <p className="text-sm font-medium text-primary-700">
                                        ~{formatSize(expectedBytes)}
                                        {files.length > 1 ? ' in total' : ''} ·{' '}
                                        {expectedPct > 0 ? `${expectedPct}% smaller` : 'not smaller'}
                                        {only ? ` · ${only.width}×${only.height}` : ''}
                                    </p>
                                    {plans.length < files.length && (
                                        <p className="text-xs text-primary-700">
                                            {files.length - plans.length} more being read
                                        </p>
                                    )}
                                    {plans.some(({ plan }) => plan.clamped) && (
                                        <p className="text-xs text-primary-700">
                                            Some goals are smaller than this tool can make, so those use its smallest.
                                        </p>
                                    )}
                                    {plans.some(({ plan }) => plan.quality === 'low') && (
                                        <p className="text-xs text-primary-700">
                                            Very small for the resolution. Expect blocky video.
                                        </p>
                                    )}
                                </>
                            )}
                        </div>
                        <p className="text-xs text-gray-600">
                            Videos are compressed one after another. Keep this tab open and the screen on, or it may
                            pause.
                            {largeResults &&
                                (canSaveToDisk()
                                    ? ` Results over ${formatSize(DISK_RESULT_BYTES)} are written straight to a folder you pick when you start.`
                                    : ' This browser keeps results in memory. For very large videos, use Chrome or Edge so they can be saved to disk.')}
                        </p>
                        <BatchList
                            items={items}
                            renderDone={(item) => item.result && <DoneSummary result={item.result} file={item.file} />}
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                            onClear={clear}
                            onDownloadAll={downloadEveryResult}
                        />
                    </div>

                    {/* Settings Panel */}
                    <div className="col-span-1 panel p-6 h-fit md:sticky md:top-24">
                        <fieldset disabled={isBusy} className="space-y-6 disabled:opacity-60">
                            <legend className="sr-only">Settings</legend>
                            <StepHeading step={2}>Settings</StepHeading>

                            {/* Size */}
                            <fieldset className="space-y-3">
                                <legend className="text-sm font-medium text-ink mb-2">How small</legend>
                                {SIZE_PRESETS.map((preset) => {
                                    const active = sizeMode === 'preset' && settings.ratio === preset.ratio;
                                    return (
                                        <button
                                            key={preset.ratio}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => choosePreset(preset.ratio)}
                                            className={cn(
                                                'w-full p-3 rounded-xl border text-left transition',
                                                active
                                                    ? 'border-primary bg-primary-50'
                                                    : 'border-gray-200 hover:border-primary-600/50 hover:bg-gray-50',
                                            )}
                                        >
                                            <p className="font-medium text-sm text-ink">{preset.label}</p>
                                            <p className="text-xs text-gray-600">{preset.description}</p>
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    aria-pressed={sizeMode === 'target'}
                                    onClick={chooseTarget}
                                    className={cn(
                                        'w-full p-3 rounded-xl border text-left transition',
                                        sizeMode === 'target'
                                            ? 'border-primary bg-primary-50'
                                            : 'border-gray-200 hover:border-primary-600/50 hover:bg-gray-50',
                                    )}
                                >
                                    <p className="font-medium text-sm text-ink">Exact size</p>
                                    <p className="text-xs text-gray-600">Aim for this size per video, in MB</p>
                                </button>
                                {sizeMode === 'target' && (
                                    <div className="space-y-1">
                                        <label htmlFor={targetId} className="text-sm text-gray-600">
                                            Target size per video (MB)
                                        </label>
                                        <Input
                                            id={targetId}
                                            type="number"
                                            inputMode="decimal"
                                            min={0.1}
                                            step={0.5}
                                            value={targetText}
                                            onChange={(event) => applyTarget(event.target.value)}
                                        />
                                        <p className="text-xs text-gray-600">
                                            A video already smaller than this is skipped with a note.
                                        </p>
                                    </div>
                                )}
                            </fieldset>

                            {/* Resolution */}
                            <fieldset className="space-y-2 pt-4 border-t border-gray-200">
                                <legend className="text-sm font-medium text-ink mb-1">Resolution</legend>
                                <div className="grid grid-cols-2 gap-2">
                                    {RESOLUTION_OPTIONS.map((opt) => (
                                        <label
                                            key={opt.value}
                                            className={cn(
                                                'rounded-xl border border-gray-200 px-3 py-2 text-sm cursor-pointer transition hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2',
                                                opt.value === 'original' && 'col-span-2',
                                            )}
                                        >
                                            <input
                                                type="radio"
                                                name="video-resolution"
                                                className="sr-only"
                                                checked={settings.resolution === opt.value}
                                                onChange={() => change((s) => ({ ...s, resolution: opt.value }))}
                                            />
                                            <span className="font-medium">
                                                {opt.label}
                                                {'detail' in opt && (
                                                    <span className="font-normal"> · {opt.detail}</span>
                                                )}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-600">A video smaller than this is never enlarged.</p>
                            </fieldset>

                            {/* Audio Settings */}
                            <div className="space-y-3 pt-4 border-t border-gray-200">
                                <span className="text-sm font-medium text-ink">Audio</span>
                                <Select
                                    value={settings.audioMode}
                                    onValueChange={(v: 'copy' | 'compress' | 'remove') =>
                                        change((s) => ({ ...s, audioMode: v }))
                                    }
                                    disabled={isBusy}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="copy">Copy audio (fastest)</SelectItem>
                                        <SelectItem value="compress">Re-encode audio</SelectItem>
                                        <SelectItem value="remove">Remove audio</SelectItem>
                                    </SelectContent>
                                </Select>

                                {settings.audioMode === 'compress' && (
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">Audio bitrate</span>
                                            <span className="text-gray-600">{settings.audioBitrate} kbps</span>
                                        </div>
                                        <Slider
                                            value={[settings.audioBitrate]}
                                            onValueChange={([v]) => change((s) => ({ ...s, audioBitrate: v }))}
                                            min={32}
                                            max={192}
                                            step={16}
                                            disabled={isBusy}
                                        />
                                    </div>
                                )}
                            </div>
                        </fieldset>
                    </div>
                </div>
            )}
        </div>
    );
}
