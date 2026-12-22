'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { GifScene } from './gif-scene';
import { Choices } from '@/components/tools/spread';
import { useCallback, useId, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { DownloadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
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

function Option({ name, note }: { name: string; note: string }) {
    return (
        <span className="py-1">
            {name}
            <span className="block text-[0.9375rem] font-normal text-gray-600">{note}</span>
        </span>
    );
}

interface DialProps {
    label: string;
    shown: string;
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (value: number) => void;
}

function Dial({ label, shown, value, onChange, ...range }: DialProps) {
    return (
        <div className="space-y-2">
            <div className="flex justify-between gap-3">
                <span className="text-ink">{label}</span>
                <span className="text-gray-600 tabular-nums">{shown}</span>
            </div>
            <Slider aria-label={label} value={[value]} onValueChange={([v]) => onChange(v)} {...range} />
        </div>
    );
}

/** What a finished file shows: its size and the way to get it. */
function DoneSummary({ result, file }: { result: GifResult; file: File }) {
    const original = file.size;
    const save = () => void downloadAll([{ name: result.fileName, blob: result.blob }], result.fileName);
    return (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
            <p className="min-w-0 flex-1 basis-40 text-ink">
                {formatSize(original)} video became a {formatSize(result.size)} GIF in{' '}
                {(result.timeTaken / 1000).toFixed(1)}s
                {result.size >= original && (
                    <span className="ml-1 text-amber-700">(GIFs are often larger than video)</span>
                )}
            </p>
            <PreviewDialog name={file.name}>
                <GifCompare before={file} after={result.blob} />
            </PreviewDialog>
            <button type="button" onClick={save} className="btn-secondary">
                <DownloadSimple aria-hidden="true" className="size-4" weight="bold" />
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
    const ids = useId();
    const { items, add, start, reset, remove, retry, cancelOne, cancelAll, isBusy, idleCount, done } =
        useVideoToGif(settings);
    useLeaveGuard(isBusy, cancelAll);
    const quality = settings.encoder === 'quality';
    const gifskiSaved = useDownloaded('gifski');
    const ready = loaded && (!quality || gifskiSaved);

    const onDrop = useCallback((files: File[]) => add(files), [add]);
    const dropzone = useDropzone({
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

    const engine = (
        <>
            <DownloadRows ids={quality ? ['ffmpeg', 'gifski'] : ['ffmpeg']} />
            {ffmpegError && (
                <p role="alert" className="mb-4 flex items-center gap-2 text-error-600">
                    <WarningCircle className="size-4 shrink-0" weight="bold" aria-hidden="true" />
                    {ffmpegError}
                </p>
            )}
        </>
    );

    if (items.length === 0) {
        return (
            <>
                {engine}
                <StartSheet
                    dropzone={dropzone}
                    title="Drop videos here"
                    hint="MP4, WebM, MOV, AVI or MKV. Any number of files, any size"
                    action="Choose videos"
                    onFiles={onDrop}
                    sample={{ label: 'Try a short sample video', files: ['video'] }}
                    inputId="video-upload"
                    scene={<GifScene />}
                />
            </>
        );
    }

    return (
        <>
            {engine}
            <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="min-w-0 space-y-5">
                    {items.length === 1 && (
                        <GifPreview
                            key={items[0].id}
                            file={items[0].file}
                            settings={settings}
                            onChange={(update) => change((prev) => ({ ...prev, ...update }))}
                        />
                    )}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        {isBusy ? (
                            <button type="button" onClick={cancelAll} className="btn-secondary">
                                Cancel all
                            </button>
                        ) : (
                            idleCount > 0 && (
                                <button
                                    type="button"
                                    onClick={start}
                                    disabled={!ready}
                                    className="btn-primary min-h-12 px-8"
                                >
                                    {idleCount === 1 ? 'Convert 1 video to GIF' : `Convert ${idleCount} videos to GIF`}
                                </button>
                            )
                        )}
                        <p className="text-[0.9375rem] text-gray-600">
                            {!ready && idleCount > 0
                                ? 'Download the video engine above first.'
                                : 'Videos are converted one after another. Longer clips take more time.'}
                        </p>
                    </div>
                    <BatchList
                        items={items}
                        renderDone={(item) => item.result && <DoneSummary result={item.result} file={item.file} />}
                        onRemove={remove}
                        onRetry={retry}
                        onCancel={cancelOne}
                        onDownloadAll={downloadEveryGif}
                    />
                    <AddFiles
                        dropzone={dropzone}
                        label="Add more videos"
                        inputId="video-upload"
                        drive={{ onFiles: onDrop }}
                    />
                </div>

                <fieldset
                    disabled={isBusy}
                    className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 disabled:opacity-60 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8"
                >
                    <legend className="sr-only">Settings</legend>
                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-ink">Encoder</h2>
                        <Choices
                            legend="Encoder"
                            name={`${ids}-encoder`}
                            className="[&>div]:flex-col"
                            value={settings.encoder}
                            onChange={(encoder) => change((prev) => ({ ...prev, encoder }))}
                            options={ENCODERS.map((encoder) => ({
                                value: encoder.value,
                                label: <Option name={encoder.label} note={encoder.description} />,
                            }))}
                        />
                    </section>

                    <section className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                        <h2 className="text-xl font-semibold text-ink">Size and smoothness</h2>
                        <Choices
                            legend="Size and smoothness"
                            name={`${ids}-preset`}
                            className="[&>div]:grid [&>div]:grid-cols-2"
                            value={String(activePreset)}
                            onChange={(value) => applyPreset(Number(value))}
                            options={PRESETS.map((preset, i) => ({
                                value: String(i),
                                label: <Option name={preset.label} note={preset.description} />,
                            }))}
                        />
                        <Dial
                            label="Frame rate"
                            shown={`${settings.fps} fps`}
                            min={5}
                            max={30}
                            step={1}
                            value={settings.fps}
                            onChange={(fps) => {
                                change((prev) => ({ ...prev, fps }));
                                setActivePreset(-1);
                            }}
                        />
                        <Dial
                            label="Width"
                            shown={`${settings.width} px`}
                            min={160}
                            max={1280}
                            step={10}
                            value={settings.width}
                            onChange={(width) => {
                                change((prev) => ({ ...prev, width }));
                                setActivePreset(-1);
                            }}
                        />
                    </section>

                    {/* With one video the preview trims it instead */}
                    {items.length !== 1 && (
                        <section className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                            <h2 className="text-xl font-semibold text-ink">Clip</h2>
                            <label htmlFor="gif-start" className="block text-ink">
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
                                className="field"
                            />
                            <Dial
                                label="Clip length"
                                shown={`${settings.duration.toFixed(1)} s`}
                                min={MIN_CLIP}
                                max={MAX_CLIP}
                                step={0.5}
                                value={settings.duration}
                                onChange={(duration) => change((prev) => ({ ...prev, duration }))}
                            />
                            <p className="text-[0.9375rem] text-gray-600">
                                Every video gets this clip. A shorter video is used from its start to its end.
                            </p>
                        </section>
                    )}

                    <p className="border-t border-dashed border-gray-300 pt-5 text-[0.9375rem] text-gray-600">
                        Each GIF has about {Math.ceil(settings.fps * settings.duration)} frames over{' '}
                        {settings.duration.toFixed(1)} s.
                    </p>
                </fieldset>
            </div>
        </>
    );
}
