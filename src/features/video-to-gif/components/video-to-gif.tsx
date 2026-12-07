'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import {
    UploadSimple,
    DownloadSimple,
    Sliders,
    Image as ImageIcon,
    WarningCircle,
} from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { BatchList } from '@/components/tools/batch-list';
import { downloadAll } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useFFmpegEngine } from '@/features/video-compressor/hooks/use-ffmpeg-engine';
import { GifPreview } from './gif-preview';
import { useVideoToGif } from '../hooks/use-video-to-gif';
import { DEFAULT_GIF_SETTINGS, MAX_CLIP, MIN_CLIP, type GifResult, type GifSettings } from '../lib/convert';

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

/** What a finished file shows: its size and the way to get it. */
function DoneSummary({ result, original }: { result: GifResult; original: number }) {
    const save = () => void downloadAll([{ name: result.fileName, blob: result.blob }], result.fileName);
    return (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
            <p className="min-w-0 flex-1 basis-40 text-xs text-gray-600">
                {formatSize(result.size)} GIF in {(result.timeTaken / 1000).toFixed(1)}s
                {result.size >= original && (
                    <span className="ml-1 text-amber-700">(GIFs are often larger than video)</span>
                )}
            </p>
            <button type="button" onClick={save} className="btn-primary text-sm">
                <DownloadSimple className="w-4 h-4" weight="duotone" />
                Download
            </button>
        </div>
    );
}

// ─── Main Component ───
export function VideoToGif() {
    const { loaded, error: ffmpegError, downloadProgress } = useFFmpegEngine();
    const [settings, setSettings] = useState<GifSettings>(DEFAULT_GIF_SETTINGS);
    const [activePreset, setActivePreset] = useState(1); // Medium
    const { items, add, start, reset, remove, retry, cancelOne, cancelAll, clear, isBusy, idleCount, done } =
        useVideoToGif(settings);
    useLeaveGuard(isBusy, cancelAll);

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

    // ─── Loading FFmpeg ───
    if (!loaded) {
        return (
            <div className="w-full max-w-3xl mx-auto">
                <div className="panel p-8 sm:p-12">
                    <div className="flex flex-col items-center justify-center gap-4 text-center">
                        {ffmpegError ? (
                            <>
                                <WarningCircle className="w-10 h-10 text-error-600" weight="duotone" />
                                <p className="text-error-600 text-sm">{ffmpegError}</p>
                                <button
                                    type="button"
                                    onClick={() => window.location.reload()}
                                    className="btn-secondary text-sm"
                                >
                                    Reload page
                                </button>
                            </>
                        ) : (
                            <>
                                <div className="relative">
                                    <div className="animate-spin rounded-full h-12 w-12 border-2 border-gray-200 border-t-primary-600" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-gray-700">
                                        {downloadProgress?.label || 'Initializing...'}
                                    </p>
                                    {downloadProgress && (
                                        <div className="w-48 h-1.5 bg-gray-100 rounded-full overflow-hidden mx-auto">
                                            <div
                                                className="h-full bg-primary-500 rounded-full transition-[width] duration-500"
                                                style={{ width: `${downloadProgress.overallPercent}%` }}
                                            />
                                        </div>
                                    )}
                                    <p className="text-xs text-gray-500">Loading video engine (~5MB)</p>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // ─── Main UI ───
    return (
        <div className="w-full space-y-5">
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
                    {items.length === 0 && <UploadSimple className="w-8 h-8 text-brand" weight="duotone" />}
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
                        {isBusy ? (
                            <button type="button" onClick={cancelAll} className="btn-secondary w-full text-sm">
                                Cancel all
                            </button>
                        ) : (
                            idleCount > 0 && (
                                <button type="button" onClick={start} className="btn-primary w-full">
                                    <ImageIcon className="w-4 h-4" aria-hidden="true" />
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
                            renderDone={(item) =>
                                item.result && <DoneSummary result={item.result} original={item.file.size} />
                            }
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                            onClear={clear}
                            onDownloadAll={downloadEveryGif}
                        />
                    </div>

                    {/* Settings Panel | 2 cols */}
                    <div className="lg:col-span-2 panel overflow-hidden">
                        <div className="px-4 py-3 border-b border-gray-200 flex items-center gap-2">
                            <Sliders className="w-4 h-4 text-gray-600" weight="duotone" />
                            <span className="text-sm font-semibold text-ink">Settings</span>
                        </div>

                        <fieldset disabled={isBusy} className="p-4 space-y-5 disabled:opacity-60">
                            <legend className="sr-only">Settings</legend>
                            {/* Quality Presets */}
                            <div className="space-y-2">
                                <span className="text-xs font-medium text-gray-600">Quality</span>
                                <div className="grid grid-cols-2 gap-2">
                                    {PRESETS.map((preset, i) => (
                                        <button
                                            key={preset.label}
                                            type="button"
                                            aria-pressed={activePreset === i}
                                            onClick={() => applyPreset(i)}
                                            className={cn(
                                                'p-2.5 rounded-xl text-left transition-colors border',
                                                activePreset === i
                                                    ? 'bg-primary-50 border-primary ring-1 ring-primary'
                                                    : 'bg-surface border-gray-300 hover:bg-washi-deep',
                                            )}
                                        >
                                            <p
                                                className={cn(
                                                    'text-sm font-semibold',
                                                    activePreset === i ? 'text-primary-700' : 'text-gray-700',
                                                )}
                                            >
                                                {preset.label}
                                            </p>
                                            <p className="text-xs text-gray-600">{preset.description}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* FPS */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label htmlFor="gif-fps" className="text-xs font-medium text-gray-600">
                                        Frame rate
                                    </label>
                                    <span className="text-xs font-mono text-gray-600">{settings.fps} fps</span>
                                </div>
                                <input
                                    id="gif-fps"
                                    type="range"
                                    min={5}
                                    max={30}
                                    step={1}
                                    value={settings.fps}
                                    onChange={(e) => {
                                        change((prev) => ({ ...prev, fps: parseInt(e.target.value) }));
                                        setActivePreset(-1);
                                    }}
                                    className="w-full h-1.5 accent-primary-600"
                                />
                                <div className="flex justify-between text-xs text-gray-600">
                                    <span>5 fps</span>
                                    <span>30 fps</span>
                                </div>
                            </div>

                            {/* Width */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label htmlFor="gif-width" className="text-xs font-medium text-gray-600">
                                        Width
                                    </label>
                                    <span className="text-xs font-mono text-gray-600">{settings.width}px</span>
                                </div>
                                <input
                                    id="gif-width"
                                    type="range"
                                    min={160}
                                    max={1280}
                                    step={10}
                                    value={settings.width}
                                    onChange={(e) => {
                                        change((prev) => ({ ...prev, width: parseInt(e.target.value) }));
                                        setActivePreset(-1);
                                    }}
                                    className="w-full h-1.5 accent-primary-600"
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
                                            <label htmlFor="gif-duration" className="text-xs font-medium text-gray-600">
                                                Clip length
                                            </label>
                                            <span className="text-xs font-mono text-gray-600">
                                                {settings.duration.toFixed(1)}s
                                            </span>
                                        </div>
                                        <input
                                            id="gif-duration"
                                            type="range"
                                            min={MIN_CLIP}
                                            max={MAX_CLIP}
                                            step={0.5}
                                            value={settings.duration}
                                            onChange={(e) =>
                                                change((prev) => ({ ...prev, duration: parseFloat(e.target.value) }))
                                            }
                                            className="w-full h-1.5 accent-primary-600"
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
