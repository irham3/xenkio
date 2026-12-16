'use client';

import { StepHeading } from '@/components/tools/step-heading';
import { useCallback, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { UploadSimple, DownloadSimple, Image as ImageIcon, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { BatchList } from '@/components/tools/batch-list';
import { GifCompare, PreviewDialog } from '@/components/tools/media-preview';
import { downloadAll } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { DownloadRows } from '@/components/tools/download-rows';
import { useFFmpegEngine } from '@/features/video-compressor/hooks/use-ffmpeg-engine';
import { GifPreview } from './gif-preview';
import { useVideoToGif } from '../hooks/use-video-to-gif';
import { DEFAULT_GIF_SETTINGS, MAX_CLIP, MIN_CLIP, type GifResult, type GifSettings } from '../lib/convert';
import { Slider } from '@/components/ui/slider';

// ─── Helpers ───
function formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// ─── Preset Definitions ───
interface Preset {
    label: string;
    description: string;
    fps: number;
    width: number;
}

const PRESETS: Preset[] = [
    { label: 'Low', description: '10 fps · 320px', fps: 10, width: 320 },
    { label: 'Medium', description: '15 fps · 480px', fps: 15, width: 480 },
    { label: 'High', description: '20 fps · 640px', fps: 20, width: 640 },
    { label: 'Ultra', description: '24 fps · 800px', fps: 24, width: 800 },
];

const ENCODERS: { value: GifSettings['encoder']; label: string; description: string }[] = [
    { value: 'fast', label: 'Fast', description: 'One palette of 256 colours' },
    { value: 'quality', label: 'Best colours', description: 'gifski. Slower, more colours' },
];

const choice = (active: boolean) =>
    cn(
        'p-2.5 rounded-xl text-left transition-colors border',
        active ? 'bg-primary-50 border-primary ring-1 ring-primary' : 'bg-surface border-gray-300 hover:bg-washi-deep',
    );

const choiceTitle = (active: boolean) => cn('text-sm font-semibold', active ? 'text-primary-700' : 'text-gray-700');

/** What a finished file shows: its size and the way to get it. */
function DoneSummary({ result, file }: { result: GifResult; file: File }) {
    const original = file.size;
    const save = () => void downloadAll([{ name: result.fileName, blob: result.blob }], result.fileName);
    return (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
            <p className="min-w-0 flex-1 basis-40 text-xs text-gray-600">
                {formatSize(result.size)} GIF in {(result.timeTaken / 1000).toFixed(1)}s
                {result.size >= original && (
                    <span className="ml-1 text-amber-700">(GIFs are often larger than video)</span>
                )}
            </p>
            <PreviewDialog name={file.name}>
                <GifCompare before={file} after={result.blob} />
            </PreviewDialog>
            <button type="button" onClick={save} className="btn-primary text-sm">
                <DownloadSimple className="w-4 h-4" weight="bold" />
                Download
            </button>
        </div>
    );
}

// ─── Main Component ───
export function VideoToGif() {
    const { loaded, error: ffmpegError } = useFFmpegEngine();
    const [settings, setSettings] = useState<GifSettings>(DEFAULT_GIF_SETTINGS);
    const [activePreset, setActivePreset] = useState(1); // Medium
    const { items, add, start, reset, remove, retry, cancelOne, cancelAll, clear, isBusy, idleCount, done } =
        useVideoToGif(settings);
    useLeaveGuard(isBusy, cancelAll);
    const quality = settings.encoder === 'quality';
    const gifskiSaved = useDownloaded('gifski');
    const ready = loaded && (!quality || gifskiSaved);

    const onDrop = useCallback((files: File[]) => add(files), [add]);
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'video/*': ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v'] },
        multiple: true,
        onDropRejected: () => toast.error('Please choose video files.'),
    });

    /** Every change of settings makes finished results out of date, so they are dropped. */
    const change = (update: (current: GifSettings) => GifSettings) => {
        setSettings(update);
        reset();
    };

    const applyPreset = (index: number) => {
        setActivePreset(index);
        const preset = PRESETS[index];
        change((prev) => ({ ...prev, fps: preset.fps, width: preset.width }));
    };

    const downloadEveryGif = () =>
        void downloadAll(
            done.flatMap((item) => (item.result ? [{ name: item.result.fileName, blob: item.result.blob }] : [])),
            'gifs.zip',
        );

    // ─── Main UI ───
    return (
        <div className="w-full space-y-5">
            <div className="panel p-4 sm:p-5">
                <DownloadRows ids={quality ? ['ffmpeg', 'gifski'] : ['ffmpeg']} />
                {ffmpegError && (
                    <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-error-600">
                        <WarningCircle className="size-4 shrink-0" weight="bold" aria-hidden="true" />
                        {ffmpegError}
                    </p>
                )}
            </div>
            <div
                {...getRootProps()}
                className={cn(
                    'dropzone cursor-pointer',
                    items.length > 0 ? 'p-6' : 'p-8 sm:p-16',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} id="video-upload" />
                <div className="flex flex-col items-center justify-center gap-4 text-center">
                    {items.length === 0 && <UploadSimple className="w-8 h-8 text-brand" weight="bold" />}
                    <div className="space-y-1.5">
                        <p className="text-base font-semibold text-gray-700">
                            {isDragActive
                                ? 'Drop your videos here'
                                : items.length > 0
                                  ? 'Add more videos'
                                  : 'Drop videos or click to browse'}
                        </p>
                        {items.length === 0 && (
                            <p className="text-sm text-gray-600">
                                MP4, WebM, MOV, AVI or MKV. Any number of files, any size
                            </p>
                        )}
                    </div>
                </div>
                <DriveLinkImport onFile={(file) => onDrop([file])} />
            </div>

            {items.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 lg:items-start">
                    {/* Queue | 3 cols */}
                    <div className="min-w-0 lg:col-span-3 space-y-4">
                        <StepHeading step={1}>Videos</StepHeading>
                        {isBusy ? (
                            <button type="button" onClick={cancelAll} className="btn-secondary w-full text-sm">
                                Cancel all
                            </button>
                        ) : (
                            idleCount > 0 && (
                                <button type="button" onClick={start} disabled={!ready} className="btn-primary w-full">
                                    <ImageIcon weight="bold" className="w-4 h-4" aria-hidden="true" />
                                    {idleCount === 1 ? 'Convert 1 video to GIF' : `Convert ${idleCount} videos to GIF`}
                                </button>
                            )
                        )}
                        {items.length === 1 && (
                            <GifPreview
                                key={items[0].id}
                                file={items[0].file}
                                settings={settings}
                                onChange={(update) => change((prev) => ({ ...prev, ...update }))}
                            />
                        )}
                        <p className="text-xs text-gray-600">
                            Videos are converted one after another. Longer clips take more time.
                        </p>
                        <BatchList
                            items={items}
                            renderDone={(item) => item.result && <DoneSummary result={item.result} file={item.file} />}
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                            onClear={clear}
                            onDownloadAll={downloadEveryGif}
                        />
                    </div>

                    {/* Settings Panel | 2 cols */}
                    <div className="lg:col-span-2 panel overflow-hidden">
                        <div className="px-4 pt-4">
                            <StepHeading step={2}>Settings</StepHeading>
                        </div>

                        <fieldset disabled={isBusy} className="p-4 space-y-5 disabled:opacity-60">
                            <legend className="sr-only">Settings</legend>
                            <div className="space-y-2">
                                <span className="text-xs font-medium text-gray-600">Encoder</span>
                                <div className="grid grid-cols-2 gap-2">
                                    {ENCODERS.map((encoder) => (
                                        <button
                                            key={encoder.value}
                                            type="button"
                                            aria-pressed={settings.encoder === encoder.value}
                                            onClick={() => change((prev) => ({ ...prev, encoder: encoder.value }))}
                                            className={choice(settings.encoder === encoder.value)}
                                        >
                                            <p className={choiceTitle(settings.encoder === encoder.value)}>
                                                {encoder.label}
                                            </p>
                                            <p className="text-xs text-gray-600">{encoder.description}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Size presets */}
                            <div className="space-y-2">
                                <span className="text-xs font-medium text-gray-600">Size and smoothness</span>
                                <div className="grid grid-cols-2 gap-2">
                                    {PRESETS.map((preset, i) => (
                                        <button
                                            key={preset.label}
                                            type="button"
                                            aria-pressed={activePreset === i}
                                            onClick={() => applyPreset(i)}
                                            className={choice(activePreset === i)}
                                        >
                                            <p className={choiceTitle(activePreset === i)}>{preset.label}</p>
                                            <p className="text-xs text-gray-600">{preset.description}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* FPS */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label id="gif-fps-label" className="text-xs font-medium text-gray-600">
                                        Frame rate
                                    </label>
                                    <span className="text-xs font-mono text-gray-600">{settings.fps} fps</span>
                                </div>
                                <Slider
                                    aria-labelledby="gif-fps-label"
                                    min={5}
                                    max={30}
                                    step={1}
                                    value={[settings.fps]}
                                    onValueChange={([v]) => {
                                        change((prev) => ({ ...prev, fps: v }));
                                        setActivePreset(-1);
                                    }}
                                />
                                <div className="flex justify-between text-xs text-gray-600">
                                    <span>5 fps</span>
                                    <span>30 fps</span>
                                </div>
                            </div>

                            {/* Width */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label id="gif-width-label" className="text-xs font-medium text-gray-600">
                                        Width
                                    </label>
                                    <span className="text-xs font-mono text-gray-600">{settings.width}px</span>
                                </div>
                                <Slider
                                    aria-labelledby="gif-width-label"
                                    min={160}
                                    max={1280}
                                    step={10}
                                    value={[settings.width]}
                                    onValueChange={([v]) => {
                                        change((prev) => ({ ...prev, width: v }));
                                        setActivePreset(-1);
                                    }}
                                />
                                <div className="flex justify-between text-xs text-gray-600">
                                    <span>160px</span>
                                    <span>1280px</span>
                                </div>
                            </div>

                            {/* Clip: with one video the preview above trims it instead */}
                            {items.length !== 1 && (
                                <div className="space-y-3 border-t border-gray-200 pt-4">
                                    <div className="space-y-1.5">
                                        <label htmlFor="gif-start" className="text-xs font-medium text-gray-600">
                                            Start at (seconds)
                                        </label>
                                        <input
                                            id="gif-start"
                                            type="number"
                                            inputMode="decimal"
                                            min={0}
                                            step={0.5}
                                            value={settings.startTime}
                                            onChange={(e) => {
                                                const value = parseFloat(e.target.value);
                                                change((prev) => ({
                                                    ...prev,
                                                    startTime: Number.isFinite(value) ? Math.max(0, value) : 0,
                                                }));
                                            }}
                                            className="field w-full"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label
                                                id="gif-duration-label"
                                                className="text-xs font-medium text-gray-600"
                                            >
                                                Clip length
                                            </label>
                                            <span className="text-xs font-mono text-gray-600">
                                                {settings.duration.toFixed(1)}s
                                            </span>
                                        </div>
                                        <Slider
                                            aria-labelledby="gif-duration-label"
                                            min={MIN_CLIP}
                                            max={MAX_CLIP}
                                            step={0.5}
                                            value={[settings.duration]}
                                            onValueChange={([v]) => change((prev) => ({ ...prev, duration: v }))}
                                        />
                                    </div>
                                    <p className="text-xs text-gray-600">
                                        Every video gets this clip. A shorter video is used from its start to its end.
                                    </p>
                                </div>
                            )}

                            {/* Estimated info */}
                            <div className="bg-washi rounded-xl p-3 space-y-1.5">
                                <p className="text-xs font-medium text-gray-600">Estimated per GIF</p>
                                <div className="flex justify-between text-xs text-gray-600">
                                    <span>Total frames</span>
                                    <span className="font-mono">{Math.ceil(settings.fps * settings.duration)}</span>
                                </div>
                                <div className="flex justify-between text-xs text-gray-600">
                                    <span>Duration</span>
                                    <span className="font-mono">{settings.duration.toFixed(1)}s</span>
                                </div>
                            </div>
                        </fieldset>
                    </div>
                </div>
            )}
        </div>
    );
}
