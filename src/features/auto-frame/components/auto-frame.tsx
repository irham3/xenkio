'use client';

import { useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DownloadSimple, FilmSlate, UploadSimple, UserFocus } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { useWakeLock } from '@/features/video-compressor/hooks/use-wake-lock';
import { formatSize } from '@/features/sound-recorder/lib/format';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { CAMERAS, DISTANCES, FOLLOWS, SHAPES } from '../constants';
import { useAutoFrame, type Settings } from '../hooks/use-auto-frame';
import { FramedPreview } from './framed-preview';

const isVideo = (file: File) => file.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv)$/i.test(file.name);
const seconds = (value: number) => `${value.toFixed(1)} s`;

const CARD =
    'block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2';

const REVEAL = {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: { duration: 0.25, ease: 'easeOut' },
} as const;

function Choices<K extends string>({
    legend,
    name,
    options,
    value,
    columns,
    onChange,
}: {
    legend: string;
    name: string;
    options: Record<K, { label: string; hint: string }>;
    value: K;
    columns: string;
    onChange: (next: K) => void;
}) {
    return (
        <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-ink">{legend}</legend>
            <div className={cn('grid gap-2', columns)}>
                {(Object.keys(options) as K[]).map((id) => (
                    <label key={id} className={CARD}>
                        <input
                            type="radio"
                            name={name}
                            className="sr-only"
                            checked={value === id}
                            onChange={() => onChange(id)}
                        />
                        <span className="block text-sm font-medium text-ink">{options[id].label}</span>
                        <span className="mt-0.5 block text-xs text-gray-600">{options[id].hint}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

export function AutoFrame() {
    const tool = useAutoFrame();
    const { source, analysis, crops, size, progress, result, settings } = tool;
    const modelSaved = useDownloaded('face');
    const busy = progress !== null;

    useLeaveGuard(busy, tool.cancel);
    useWakeLock(busy);
    useLeaveGuard(tool.unsaved && !busy, undefined, {
        title: 'Leave without downloading?',
        description: 'The framed video has not been downloaded yet and will be lost.',
        leave: 'Leave',
        stay: 'Stay',
    });

    const { load, unsaved } = tool;
    const addFiles = useCallback(
        (files: File[]) => {
            const file = files.find(isVideo);
            if (!file) {
                toast.error('Choose a video: MP4, MOV, WebM or MKV.');
                return;
            }
            if (unsaved && !window.confirm('Replace the video? The framed one has not been downloaded.')) return;
            void load(file);
        },
        [load, unsaved],
    );
    const dragging = useWindowDrop(addFiles, !busy);
    const { getRootProps, getInputProps } = useDropzone({
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        disabled: busy,
        accept: { 'video/*': [] },
    });

    const set =
        <K extends keyof Settings>(key: K) =>
        (value: Settings[K]) =>
            tool.change({ [key]: value });

    const download = () => {
        if (!result || !source) return;
        const base = source.file.name.replace(/\.[^/.]+$/, '') || 'video';
        try {
            save(result.blob, `${base}-framed-${SHAPES[settings.shape].label.replace(':', 'x')}.mp4`);
            tool.markSaved();
        } catch {
            toast.error('The file could not be saved.');
        }
    };

    const info = source?.info;

    return (
        <div className="w-full space-y-6">
            <section className="space-y-4" aria-label="Video">
                {source && <StepHeading step={1}>Video</StepHeading>}
                <div
                    {...getRootProps({ 'aria-label': 'Choose a video' })}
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
                            ? 'Drop to open the video'
                            : source
                              ? 'Choose another video'
                              : 'Drop a video anywhere on this page, or click to choose'}
                    </p>
                    {!source && (
                        <p className="text-sm text-gray-600">
                            MP4, MOV, WebM or MKV with people in it. It stays on this device
                        </p>
                    )}
                </div>
                <DriveLinkImport onFile={(file) => addFiles([file])} />
                {source && info && (
                    <p className="font-mono text-xs text-gray-600 tabular-nums">
                        {source.file.name} · {info.width} × {info.height} · {seconds(info.duration)} ·{' '}
                        {formatSize(source.file.size)}
                    </p>
                )}
                {tool.error && !analysis && (
                    <p role="alert" className="text-sm text-red-700">
                        {tool.error}
                    </p>
                )}
            </section>

            {source && size && (
                <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                    <StepHeading step={2}>Frame it</StepHeading>
                    <fieldset className="space-y-4" disabled={busy}>
                        <Choices
                            legend="Shape"
                            name="auto-frame-shape"
                            options={SHAPES}
                            value={settings.shape}
                            columns="grid-cols-2 sm:grid-cols-4"
                            onChange={set('shape')}
                        />
                        <div className="grid gap-4 lg:grid-cols-3">
                            <Choices
                                legend="Distance"
                                name="auto-frame-distance"
                                options={DISTANCES}
                                value={settings.distance}
                                columns="grid-cols-1"
                                onChange={set('distance')}
                            />
                            <Choices
                                legend="Follow"
                                name="auto-frame-follow"
                                options={FOLLOWS}
                                value={settings.follow}
                                columns="grid-cols-1"
                                onChange={set('follow')}
                            />
                            <Choices
                                legend="Camera"
                                name="auto-frame-camera"
                                options={CAMERAS}
                                value={settings.camera}
                                columns="grid-cols-1"
                                onChange={set('camera')}
                            />
                        </div>
                    </fieldset>

                    {!modelSaved && (
                        <div className="space-y-2 border-t border-dashed border-gray-200 pt-4">
                            <DownloadRows ids={['face']} compact />
                            <p className="text-xs text-gray-600">
                                Face detection runs on this device. Download it once in Models and engines above; it is
                                saved for offline use.
                            </p>
                        </div>
                    )}

                    {analysis && crops ? (
                        tool.facesFound ? (
                            <FramedPreview
                                url={source.url}
                                frame={analysis.frame}
                                timestamps={analysis.timestamps}
                                crops={crops}
                                size={size}
                            />
                        ) : (
                            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                                No faces were found, so there is nothing to follow. Try a video where people face the
                                camera at least some of the time.
                            </p>
                        )
                    ) : (
                        !busy && (
                            <Button className="h-12 px-8" disabled={!modelSaved} onClick={() => void tool.findFaces()}>
                                <UserFocus weight="bold" aria-hidden />
                                Find faces
                            </Button>
                        )
                    )}

                    {progress && (
                        <div
                            className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4"
                            role="status"
                            aria-live="polite"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                                <p className="text-sm text-ink">
                                    {progress.step}{' '}
                                    <span className="font-mono text-xs text-gray-600 tabular-nums">
                                        {progress.percent}%
                                    </span>
                                </p>
                                <Button size="sm" variant="outline" className="h-11" onClick={tool.cancel}>
                                    Cancel
                                </Button>
                            </div>
                            <Progress
                                value={progress.percent}
                                className="h-2"
                                role="progressbar"
                                aria-label={progress.step}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={progress.percent}
                            />
                        </div>
                    )}

                    {tool.error && analysis && (
                        <p role="alert" className="text-sm text-red-700">
                            {tool.error}
                        </p>
                    )}

                    {analysis && tool.facesFound && !result && !busy && (
                        <div className="flex flex-wrap items-center gap-3">
                            <Button className="h-12 px-8" onClick={() => void tool.save()}>
                                <FilmSlate weight="bold" aria-hidden />
                                Make framed video
                            </Button>
                            <p className="text-sm text-gray-600">
                                Settings change the preview at once. The video is written when you are happy with it.
                            </p>
                        </div>
                    )}
                </section>
            )}

            <AnimatePresence>
                {source && result && size && (
                    <motion.section key={result.url} className="panel space-y-5 p-4 sm:p-6" {...REVEAL}>
                        <StepHeading step={3}>Watch and download</StepHeading>
                        <video
                            src={result.url}
                            controls
                            playsInline
                            className="mx-auto max-h-[70vh] rounded-lg bg-black"
                        />
                        <div className="flex flex-wrap items-center gap-3">
                            <Button className="h-12 px-8" onClick={download}>
                                <DownloadSimple weight="bold" aria-hidden />
                                Download MP4
                            </Button>
                            <span className="font-mono text-xs text-gray-600 tabular-nums">
                                {size.width} × {size.height} · {formatSize(result.blob.size)}
                            </span>
                        </div>
                    </motion.section>
                )}
            </AnimatePresence>
        </div>
    );
}
