'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { VideoCompressorScene } from './video-compressor-scene';
import type { DriveRemote } from '@/lib/drive-import';
import { useCallback, useId, useMemo, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BatchList } from '@/components/tools/batch-list';
import { DriveLinkImport } from '@/components/shared';
import { downloadAll } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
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
import { Choices } from '@/components/tools/spread';
import { PreviewDialog, useBlobSrc, VideoCompare } from '@/components/tools/media-preview';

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
                <p className="text-ink">
                    {formatSize(original)} became <strong className="font-semibold">{formatSize(result.size)}</strong>
                    {notSmaller ? (
                        <span className="ml-1 text-amber-700">, not smaller than the original</span>
                    ) : (
                        <span className="ml-1 text-success-700">
                            , {saved > 0 ? `${saved}% smaller` : 'under 1% smaller'}
                        </span>
                    )}
                    <span className="ml-1 text-gray-600">in {formatTime(result.timeTaken)}</span>
                </p>
                {result.savedAs && <p className="truncate text-gray-600">Saved as {result.savedAs}</p>}
                {result.note && <p className="text-gray-600">{result.note}</p>}
            </div>
            <PreviewDialog name={file.name}>
                <VideoCompare before={isDriveStub(file) ? null : file} after={result.preview} />
            </PreviewDialog>
            {result.blob && (
                <button type="button" onClick={save} className="btn-secondary">
                    <DownloadSimple aria-hidden="true" className="size-4" weight="bold" />
                    Download
                </button>
            )}
        </div>
    );
}

/** The video that is about to be made smaller, large. */
function Film({ file }: { file: File }) {
    const src = useBlobSrc(file);
    return (
        <video
            ref={src}
            controls
            playsInline
            preload="metadata"
            aria-label={file.name}
            className="theme-fixed max-h-[28rem] w-full bg-[#141414] shadow-md"
        />
    );
}

function Option({ name, note }: { name: string; note: string }) {
    return (
        <span className="py-1">
            {name}
            <span className="block text-[0.9375rem] font-normal text-gray-600">{note}</span>
        </span>
    );
}

export function VideoCompressor() {
    const [settings, setSettings] = useState<CompressionSettings>(DEFAULT_SETTINGS);
    const [sizeMode, setSizeMode] = useState<'preset' | 'target'>('preset');
    const [targetText, setTargetText] = useState('');
    const targetId = useId();
    const { items, add, begin, reset, remove, retry, cancelOne, cancelAll, isBusy, idleCount, done } =
        useVideoCompressor(settings);

    // The queue keeps the screen on and asks before the user leaves, until the last video is finished
    useLeaveGuard(isBusy, cancelAll);
    useWakeLock(isBusy);

    const onDrop = useCallback((files: File[]) => add(files), [add]);
    const dropzone = useDropzone({
        onDrop,
        accept: { 'video/*': ['.mp4', '.webm', '.mov', '.mkv', '.avi'] },
        multiple: true,
        onDropRejected: () => toast.error('Please choose MP4, WebM, MOV, MKV or AVI files.'),
    });

    const addRemote = (remote: DriveRemote) => add([driveStub(remote)]);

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

    // One local video is shown large; with several, the list carries them
    const shown = items.length === 1 && !isDriveStub(items[0].file) ? items[0].file : null;
    const sizeKey = sizeMode === 'target' ? 'target' : String(settings.ratio);

    if (items.length === 0) {
        return (
            <StartSheet
                dropzone={dropzone}
                title="Drop videos here"
                hint="MP4, WebM, MOV, MKV or AVI. Any number of files, any size"
                action="Choose videos"
                onFiles={onDrop}
                sample={{ label: 'Try a short sample video', files: ['video'] }}
                drive={false}
                scene={<VideoCompressorScene />}
            >
                <DriveLinkImport onRemote={addRemote} />
            </StartSheet>
        );
    }

    return (
        <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0 space-y-5">
                {shown && <Film file={shown} />}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {isBusy ? (
                        <button type="button" onClick={cancelAll} className="btn-secondary">
                            Cancel all
                        </button>
                    ) : (
                        idleCount > 0 && (
                            <button
                                type="button"
                                onClick={() => void begin()}
                                disabled={!canStart}
                                className="btn-primary min-h-12 px-8"
                            >
                                {idleCount === 1 ? 'Compress 1 video' : `Compress ${idleCount} videos`}
                            </button>
                        )
                    )}
                    <div aria-live="polite">
                        {plans.length === 0 ? (
                            <p className="text-gray-600">Reading video…</p>
                        ) : (
                            <p className="font-medium text-ink">
                                About {formatSize(expectedBytes)}
                                {files.length > 1 ? ' in total' : ''},{' '}
                                {expectedPct > 0 ? `${expectedPct}% smaller` : 'not smaller'}
                                {only ? `, ${only.width}×${only.height}` : ''}
                            </p>
                        )}
                    </div>
                </div>
                <div className="space-y-1 text-[0.9375rem] text-gray-600">
                    {plans.length > 0 && plans.length < files.length && (
                        <p>{files.length - plans.length} more being read</p>
                    )}
                    {plans.some(({ plan }) => plan.clamped) && (
                        <p>Some goals are smaller than this tool can make, so those use its smallest.</p>
                    )}
                    {plans.some(({ plan }) => plan.quality === 'low') && (
                        <p>Very small for the resolution. Expect blocky video.</p>
                    )}
                    <p>
                        Videos are compressed one after another. Keep this tab open and the screen on, or it may pause.
                        {largeResults &&
                            (canSaveToDisk()
                                ? ` Results over ${formatSize(DISK_RESULT_BYTES)} are written straight to a folder you pick when you start.`
                                : ' This browser keeps results in memory. For very large videos, use Chrome or Edge so they can be saved to disk.')}
                    </p>
                </div>
                <BatchList
                    items={items}
                    renderDone={(item) => item.result && <DoneSummary result={item.result} file={item.file} />}
                    onRemove={remove}
                    onRetry={retry}
                    onCancel={cancelOne}
                    onDownloadAll={downloadEveryResult}
                />
                <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                    <AddFiles dropzone={dropzone} label="Add more videos" />
                    <DriveLinkImport onRemote={addRemote} />
                </div>
            </div>

            <fieldset
                disabled={isBusy}
                className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 disabled:opacity-60 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8"
            >
                <legend className="sr-only">Settings</legend>

                <section className="space-y-2">
                    <h2 className="text-xl font-semibold text-ink">How small</h2>
                    <Choices
                        legend="How small"
                        name={`${targetId}-size`}
                        className="[&>div]:flex-col"
                        value={sizeKey}
                        onChange={(value) => (value === 'target' ? chooseTarget() : choosePreset(Number(value)))}
                        options={[
                            ...SIZE_PRESETS.map((preset) => ({
                                value: String(preset.ratio),
                                label: <Option name={preset.label} note={preset.description} />,
                            })),
                            {
                                value: 'target',
                                label: <Option name="Exact size" note="Aim for this size per video, in MB" />,
                            },
                        ]}
                    />
                    {sizeMode === 'target' && (
                        <div className="space-y-1">
                            <label htmlFor={targetId} className="text-ink">
                                Target size per video (MB)
                            </label>
                            <input
                                id={targetId}
                                type="number"
                                inputMode="decimal"
                                min={0.1}
                                step={0.5}
                                value={targetText}
                                onChange={(event) => applyTarget(event.target.value)}
                                className="field"
                            />
                            <p className="text-[0.9375rem] text-gray-600">
                                A video already smaller than this is skipped with a note.
                            </p>
                        </div>
                    )}
                </section>

                <section className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                    <h2 className="text-xl font-semibold text-ink">Resolution</h2>
                    <Choices
                        legend="Resolution"
                        name={`${targetId}-resolution`}
                        value={settings.resolution}
                        onChange={(resolution) => change((s) => ({ ...s, resolution }))}
                        options={RESOLUTION_OPTIONS.map((opt) => ({
                            value: opt.value,
                            label: 'detail' in opt ? `${opt.label}, ${opt.detail}` : opt.label,
                        }))}
                    />
                    <p className="text-[0.9375rem] text-gray-600">A video smaller than this is never enlarged.</p>
                </section>

                <section className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                    <h2 className="text-xl font-semibold text-ink">Audio</h2>
                    <Select
                        value={settings.audioMode}
                        onValueChange={(v: 'copy' | 'compress' | 'remove') => change((s) => ({ ...s, audioMode: v }))}
                        disabled={isBusy}
                    >
                        <SelectTrigger aria-label="Audio">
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
                            <div className="flex justify-between gap-3">
                                <span className="text-ink">Audio bitrate</span>
                                <span className="text-gray-600 tabular-nums">{settings.audioBitrate} kbps</span>
                            </div>
                            <Slider
                                aria-label="Audio bitrate"
                                value={[settings.audioBitrate]}
                                onValueChange={([v]) => change((s) => ({ ...s, audioBitrate: v }))}
                                min={32}
                                max={192}
                                step={16}
                                disabled={isBusy}
                            />
                        </div>
                    )}
                </section>
            </fieldset>
        </div>
    );
}
