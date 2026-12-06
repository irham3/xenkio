'use client';

import { useState, useCallback, useEffect, useId } from 'react';
import { useDropzone } from 'react-dropzone';
import {
    UploadSimple,
    DownloadSimple,
    FileVideo,
    Sliders,
    CheckCircle,
    ArrowsClockwise,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { DriveLinkImport } from '@/components/shared';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useVideoCompressor, isCancelledError, outputName } from '../hooks/use-video-compressor';
import { CompressionSettings, CompressionResult, SourceInfo } from '../types';
import { DEFAULT_SETTINGS, DISK_RESULT_BYTES, RESOLUTION_OPTIONS, SIZE_PRESETS } from '../constants';
import { driveInput, localInput, type VideoInput } from '../lib/inputs';
import { canSaveToDisk, pickMp4Destination } from '../lib/save-picker';
import { outputDimensions, planOutput, shortSide, type QualityHint } from '../lib/plan';
import { probeVideo } from '../lib/probe';

const MB = 1024 * 1024;

const QUALITY_NOTES: Record<Exclude<QualityHint, 'good'>, string> = {
    soft: 'Slightly soft at this size. A lower resolution would look sharper.',
    low: 'Very small for this resolution. Expect blocky video.',
};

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

export function VideoCompressor() {
    const { isCompressing, progress, compressVideo, cancel } = useVideoCompressor();
    const [file, setFile] = useState<VideoInput | null>(null);
    const [result, setResult] = useState<CompressionResult | null>(null);
    const [settings, setSettings] = useState<CompressionSettings>(DEFAULT_SETTINGS);
    const [info, setInfo] = useState<SourceInfo | null>(null);
    const [sizeMode, setSizeMode] = useState<'preset' | 'target'>('preset');
    const [targetText, setTargetText] = useState('');
    const targetId = useId();

    // Read the video's length and dimensions so every option can show what it would produce
    useEffect(() => {
        if (!file) return;
        let stale = false;
        probeVideo(file).then(
            (source) => {
                if (!stale) setInfo(source);
            },
            (err: unknown) => {
                if (stale) return;
                toast.error(err instanceof Error ? err.message : 'This video could not be read.');
                setFile(null);
            },
        );
        return () => {
            stale = true;
        };
    }, [file]);

    // Release the previous result's blob URL when it is replaced or the tool unmounts
    useEffect(
        () => () => {
            if (result?.url) URL.revokeObjectURL(result.url);
        },
        [result],
    );

    const load = useCallback((video: VideoInput) => {
        setInfo(null);
        setFile(video);
        setResult(null);
    }, []);

    const onDrop = useCallback(
        (acceptedFiles: File[]) => {
            const video = acceptedFiles[0];
            if (!video) return;

            const validTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska', 'video/avi'];
            if (!validTypes.includes(video.type) && !video.name.match(/\.(mp4|webm|mov|mkv|avi)$/i)) {
                toast.error('Unsupported file type. Please upload MP4, WebM, MOV, MKV, or AVI.');
                return;
            }

            load(localInput(video));
        },
        [load],
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'video/*': ['.mp4', '.webm', '.mov', '.mkv', '.avi'] },
        maxFiles: 1,
        multiple: false,
        disabled: isCompressing,
        onDropRejected: () => toast.error('Please drop a single MP4, WebM, MOV, MKV, or AVI file.'),
    });

    const handleCompress = async () => {
        if (!file) return;

        // A big result goes straight to a file the user picks, so memory never limits its size. The dialog needs
        // this click, so it opens before anything is awaited.
        let handle: FileSystemFileHandle | null = null;
        if (plan && plan.bytes > DISK_RESULT_BYTES && canSaveToDisk()) {
            try {
                handle = await pickMp4Destination(outputName(file.name));
            } catch (err) {
                if (!(err instanceof DOMException && err.name === 'AbortError'))
                    toast.error('Could not open the save dialog.');
                return;
            }
        }

        try {
            const res = await compressVideo(file, settings, handle);
            setResult(res);
            const pctSaved = Math.round(((file.size - res.size) / file.size) * 100);
            if (res.size >= file.size) {
                toast.warning(
                    settings.resolution === 'original'
                        ? 'This video is already well compressed at its current resolution. Pick a lower resolution for a smaller file.'
                        : 'The output is not smaller than your original',
                );
            } else if (pctSaved > 0) {
                toast.success(`Compressed: ${pctSaved}% smaller in ${formatTime(res.timeTaken)}`);
            } else {
                toast.info('Compression complete');
            }
        } catch (err) {
            if (isCancelledError(err)) {
                toast.info('Compression cancelled');
                return;
            }
            toast.error(err instanceof Error ? err.message : 'Compression failed. Please try again.');
        }
    };

    const handleDownload = () => {
        if (!result?.url || result.size === 0) {
            toast.error('Download not available, the file may be corrupted.');
            return;
        }
        const a = document.createElement('a');
        a.href = result.url;
        a.download = result.fileName;
        a.click();
    };

    const handleReset = () => {
        setFile(null);
        setInfo(null);
        setResult(null);
        setSettings(DEFAULT_SETTINGS);
        setSizeMode('preset');
        setTargetText('');
    };

    const choosePreset = (ratio: number) => {
        setSizeMode('preset');
        setSettings((s) => ({ ...s, ratio, targetBytes: null }));
    };

    const applyTarget = (text: string) => {
        setTargetText(text);
        const megabytes = Number(text);
        setSettings((s) => ({ ...s, targetBytes: megabytes > 0 ? Math.round(megabytes * MB) : null }));
    };

    const chooseTarget = () => {
        setSizeMode('target');
        if (!file) return;
        applyTarget(String(Math.max(1, Math.round((file.size * settings.ratio) / MB))));
    };

    const savedPct = result && file ? Math.round(((file.size - result.size) / file.size) * 100) : 0;
    const isNotSmaller = !!result && !!file && result.size >= file.size;

    const plan = info ? planOutput(info, settings) : null;
    const targetTooBig = sizeMode === 'target' && !!file && (settings.targetBytes ?? 0) >= file.size;
    const canCompress =
        !!plan && !isCompressing && (sizeMode === 'preset' || (!!settings.targetBytes && !targetTooBig));
    const diskReady = canSaveToDisk();
    const planPct = plan && info ? Math.round((1 - plan.bytes / info.size) * 100) : 0;

    // A lower resolution that would not look blocky at the same size goal
    const sharperChoice =
        info && plan?.quality === 'low'
            ? RESOLUTION_OPTIONS.filter((opt) => opt.value !== 'original' && Number(opt.value) < shortSide(plan)).find(
                  (opt) => planOutput(info, { ...settings, resolution: opt.value }).quality !== 'low',
              )
            : undefined;

    return (
        <div className="w-full space-y-6">
            {/* Dropzone */}
            {!file && (
                <div className="space-y-4">
                    <div
                        {...getRootProps()}
                        className={cn(
                            'dropzone cursor-pointer px-6 py-14 sm:py-20',
                            isDragActive && 'border-primary bg-primary-50',
                        )}
                    >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center justify-center text-center space-y-4">
                            <UploadSimple className="w-8 h-8 text-brand" weight="duotone" />
                            <div className="space-y-1">
                                <p className="text-lg font-medium text-ink">
                                    {isDragActive ? 'Drop your video here' : 'Drop a video file or click to browse'}
                                </p>
                                <p className="text-sm text-gray-600">MP4, WebM, MOV, MKV or AVI, any size</p>
                            </div>
                        </div>
                    </div>
                    <DriveLinkImport onRemote={(remote) => load(driveInput(remote))} disabled={isCompressing} />
                </div>
            )}

            {/* File Selected | Settings & Compress */}
            {file && !result && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* File Info + Compress Button */}
                    <div className="col-span-1 md:col-span-2 space-y-6 md:sticky md:top-24 md:self-start">
                        {/* File Card */}
                        <div className="panel p-6 flex items-center gap-4">
                            <div className="p-3 rounded-xl bg-gray-100 shrink-0">
                                <FileVideo className="w-6 h-6 text-ink" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="font-medium truncate max-w-md text-ink">{file.name}</p>
                                <p className="text-sm text-gray-600">{formatSize(file.size)}</p>
                            </div>
                            <Button variant="ghost" size="sm" onClick={handleReset} disabled={isCompressing}>
                                Change
                            </Button>
                        </div>

                        {/* What the current choices produce */}
                        <div
                            className="bg-primary-50 border border-primary-100 rounded-xl px-5 py-3 space-y-1"
                            aria-live="polite"
                        >
                            {plan ? (
                                <>
                                    <p className="text-sm font-medium text-primary-700">
                                        ~{formatSize(plan.bytes)} ·{' '}
                                        {planPct > 0 ? `${planPct}% smaller` : 'not smaller'} · {plan.width}×
                                        {plan.height}
                                    </p>
                                    <p className="text-xs text-primary-700">
                                        ~{plan.kbps.toLocaleString()} kbps video ·{' '}
                                        {settings.audioMode === 'remove'
                                            ? 'No audio'
                                            : settings.audioMode === 'copy'
                                              ? 'Audio copied'
                                              : `Audio ${settings.audioBitrate}k`}
                                    </p>
                                </>
                            ) : (
                                <p className="text-sm text-primary-700">Reading video…</p>
                            )}
                            {plan && plan.bytes > DISK_RESULT_BYTES && (
                                <p className="text-xs text-primary-700">
                                    {diskReady
                                        ? 'Large result: you will pick where to save it, and it is written straight to disk.'
                                        : 'This browser keeps the result in memory. For very large videos, use Chrome or Edge so it can save to disk.'}
                                </p>
                            )}
                            {plan?.clamped && (
                                <p className="text-xs text-primary-700">
                                    That is smaller than this tool can make. ~{formatSize(plan.bytes)} is the minimum.
                                </p>
                            )}
                            {plan && plan.quality !== 'good' && (
                                <p className="text-xs text-primary-700">
                                    {QUALITY_NOTES[plan.quality]}
                                    {sharperChoice && (
                                        <>
                                            {' '}
                                            <button
                                                type="button"
                                                className="underline font-medium"
                                                onClick={() =>
                                                    setSettings((s) => ({ ...s, resolution: sharperChoice.value }))
                                                }
                                            >
                                                Use {sharperChoice.detail}
                                            </button>
                                        </>
                                    )}
                                </p>
                            )}
                        </div>

                        {/* Progress or Compress Button */}
                        {isCompressing ? (
                            <div className="panel p-8 space-y-4">
                                <div className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2">
                                        <ArrowsClockwise
                                            className="w-4 h-4 text-primary-600 animate-spin"
                                            weight="duotone"
                                        />
                                        <span className="font-medium text-ink">Compressing...</span>
                                    </div>
                                    <span className="text-gray-600">{progress}%</span>
                                </div>
                                <Progress value={progress} className="h-2" />
                                <p className="text-xs text-gray-500 text-center">
                                    Larger files take longer. Keep this tab open and the screen on, or it may pause.
                                </p>
                                <Button variant="outline" size="sm" onClick={cancel} className="w-full">
                                    Cancel
                                </Button>
                            </div>
                        ) : (
                            <Button onClick={handleCompress} disabled={!canCompress} size="lg" className="w-full">
                                {plan ? `Compress to ~${formatSize(plan.bytes)}` : 'Reading video…'}
                            </Button>
                        )}
                    </div>

                    {/* Settings Panel */}
                    <div className="col-span-1 panel p-6 space-y-6 h-fit">
                        <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                            <Sliders className="w-5 h-5 text-primary-600" weight="duotone" />
                            <h2 className="font-semibold text-lg">Settings</h2>
                        </div>

                        {/* Size */}
                        <fieldset className="space-y-3">
                            <legend className="text-sm font-medium text-ink mb-2">How small</legend>
                            {SIZE_PRESETS.map((preset) => {
                                const active = sizeMode === 'preset' && settings.ratio === preset.ratio;
                                const estimate = info
                                    ? planOutput(info, { ...settings, ratio: preset.ratio, targetBytes: null })
                                    : null;
                                return (
                                    <button
                                        key={preset.ratio}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => choosePreset(preset.ratio)}
                                        className={cn(
                                            'w-full flex items-center justify-between p-3 rounded-xl border text-left transition',
                                            active
                                                ? 'border-primary bg-primary-50'
                                                : 'border-gray-200 hover:border-primary-600/50 hover:bg-gray-50',
                                        )}
                                    >
                                        <div>
                                            <p className="font-medium text-sm text-ink">{preset.label}</p>
                                            <p className="text-xs text-gray-600">{preset.description}</p>
                                        </div>
                                        {estimate && info && (
                                            <div className="text-right shrink-0 ml-2">
                                                <p className="text-sm font-semibold text-primary-600">
                                                    ~{formatSize(estimate.bytes)}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {Math.max(0, Math.round((1 - estimate.bytes / info.size) * 100))}%
                                                    smaller
                                                </p>
                                            </div>
                                        )}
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
                                <p className="text-xs text-gray-600">Pick the file size you need, in MB</p>
                            </button>
                            {sizeMode === 'target' && (
                                <div className="space-y-1">
                                    <label htmlFor={targetId} className="text-sm text-gray-600">
                                        Target size (MB)
                                    </label>
                                    <Input
                                        id={targetId}
                                        type="number"
                                        inputMode="decimal"
                                        min={0.1}
                                        step={0.5}
                                        value={targetText}
                                        onChange={(event) => applyTarget(event.target.value)}
                                        aria-invalid={targetTooBig}
                                    />
                                    {targetTooBig && file && (
                                        <p className="text-xs text-error-600">
                                            Choose a size below the original ({formatSize(file.size)}).
                                        </p>
                                    )}
                                </div>
                            )}
                        </fieldset>

                        {/* Resolution */}
                        <fieldset className="space-y-2 pt-4 border-t border-gray-200">
                            <legend className="text-sm font-medium text-ink mb-1">Resolution</legend>
                            <div className="grid grid-cols-2 gap-2">
                                {RESOLUTION_OPTIONS.map((opt) => {
                                    const unavailable =
                                        !!info && opt.value !== 'original' && Number(opt.value) >= shortSide(info);
                                    const dims = info ? outputDimensions(info, opt.value) : null;
                                    return (
                                        <label
                                            key={opt.value}
                                            className={cn(
                                                'rounded-xl border px-3 py-2 text-sm cursor-pointer transition has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2',
                                                opt.value === 'original' && 'col-span-2',
                                                unavailable
                                                    ? 'border-gray-100 text-gray-400 cursor-not-allowed'
                                                    : 'border-gray-200 hover:border-primary-600/50',
                                            )}
                                        >
                                            <input
                                                type="radio"
                                                name="video-resolution"
                                                className="sr-only"
                                                checked={settings.resolution === opt.value}
                                                disabled={unavailable}
                                                onChange={() => setSettings((s) => ({ ...s, resolution: opt.value }))}
                                            />
                                            <span className="font-medium">
                                                {opt.label}
                                                {'detail' in opt && (
                                                    <span className="font-normal"> · {opt.detail}</span>
                                                )}
                                            </span>
                                            {dims && (
                                                <span className="block text-xs text-gray-500">
                                                    {unavailable
                                                        ? Number(opt.value) === shortSide(info)
                                                            ? 'Same as original'
                                                            : 'Larger than your video'
                                                        : `${dims.width}×${dims.height}`}
                                                </span>
                                            )}
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>

                        {/* Audio Settings */}
                        <div className="space-y-3 pt-4 border-t border-gray-200">
                            <span className="text-sm font-medium text-ink">Audio</span>
                            <Select
                                value={settings.audioMode}
                                onValueChange={(v: 'copy' | 'compress' | 'remove') =>
                                    setSettings((s) => ({ ...s, audioMode: v }))
                                }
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
                                        onValueChange={([v]) => setSettings((s) => ({ ...s, audioBitrate: v }))}
                                        min={32}
                                        max={192}
                                        step={16}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="panel p-8 space-y-6">
                    <div className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-success-600" weight="duotone" />
                        <h2 className="text-xl font-semibold text-ink">Compression complete</h2>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:gap-4">
                        <div className="text-center p-4 rounded-xl bg-gray-50 border border-gray-200">
                            <p className="text-sm text-gray-600">Original</p>
                            <p className="text-lg font-semibold text-ink mt-1">{formatSize(file!.size)}</p>
                        </div>
                        <div className="text-center p-4 rounded-xl bg-gray-50 border border-gray-200">
                            <p className="text-sm text-gray-600">Compressed</p>
                            <p className="text-lg font-semibold text-primary-600 mt-1">{formatSize(result.size)}</p>
                        </div>
                        <div className="text-center p-4 rounded-xl bg-success-50 border border-success-100">
                            <p className="text-sm text-gray-600">Saved</p>
                            <p className="text-lg font-semibold text-success-700 mt-1">
                                {isNotSmaller ? 'Nothing' : savedPct > 0 ? `${savedPct}%` : '<1%'}
                            </p>
                        </div>
                    </div>

                    {result.timeTaken > 0 && (
                        <p className="text-xs text-gray-500 text-center">Processed in {formatTime(result.timeTaken)}</p>
                    )}

                    <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                        {result.savedAs ? (
                            <p className="flex-1 self-center text-sm text-ink">
                                Saved as <span className="font-medium">{result.savedAs}</span>
                            </p>
                        ) : (
                            <Button onClick={handleDownload} size="lg" className="flex-1 gap-2">
                                <DownloadSimple className="w-4 h-4" weight="duotone" />
                                Download ({formatSize(result.size)})
                            </Button>
                        )}
                        <Button variant="outline" size="lg" onClick={handleReset}>
                            New video
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
