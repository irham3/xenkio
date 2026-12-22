'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { AutoFrameScene } from './auto-frame-scene';
import { useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DownloadSimple, FilmSlate, UserFocus } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { Choices } from '@/components/tools/spread';
import { Progress } from '@/components/ui/progress';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { useWakeLock } from '@/features/video-compressor/hooks/use-wake-lock';
import { formatSize } from '@/features/sound-recorder/lib/format';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { CAMERAS, DISTANCES, FOLLOWS, SHAPES } from '../constants';
import { useAutoFrame, type Settings } from '../hooks/use-auto-frame';
import { FramedPreview } from './framed-preview';

const isVideo = (file: File) => file.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv)$/i.test(file.name);
const seconds = (value: number) => `${value.toFixed(1)} s`;

const REVEAL = {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: { duration: 0.25, ease: 'easeOut' },
} as const;

interface SettingProps<K extends string> {
    title: string;
    options: Record<K, { label: string; hint: string }>;
    value: K;
    onChange: (next: K) => void;
}

/** One framing choice. The line under it says what the picked option does. */
function Setting<K extends string>({ title, options, value, onChange }: SettingProps<K>) {
    return (
        <div>
            <h2 className="text-xl font-semibold text-ink">{title}</h2>
            <Choices
                legend={title}
                name={`auto-frame-${title.toLowerCase()}`}
                value={value}
                onChange={onChange}
                options={(Object.keys(options) as K[]).map((id) => ({ value: id, label: options[id].label }))}
            />
            <p className="text-[0.9375rem] text-gray-600">{options[value].hint}</p>
        </div>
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
    const dropzone = useDropzone({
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

    const problem = tool.error && (
        <p role="alert" className="font-medium text-error-600">
            {tool.error}
        </p>
    );

    if (!source) {
        return (
            <div className="space-y-5">
                <StartSheet
                    dropzone={dropzone}
                    title={dragging ? 'Let go to add it' : 'Drop a wide video here'}
                    hint="MP4, MOV, WebM or MKV with people in it. It stays on this device"
                    action="Choose a video"
                    onFiles={addFiles}
                    disabled={busy}
                    scene={<AutoFrameScene />}
                />
                {problem}
            </div>
        );
    }

    const info = source.info;

    return (
        <div className="space-y-6">
            <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="min-w-0 space-y-4">
                    {analysis && crops && size && tool.facesFound ? (
                        <FramedPreview
                            url={source.url}
                            frame={analysis.frame}
                            timestamps={analysis.timestamps}
                            crops={crops}
                            size={size}
                        />
                    ) : (
                        <video
                            src={source.url}
                            controls
                            playsInline
                            preload="metadata"
                            aria-label={source.file.name}
                            className="theme-fixed max-h-[28rem] w-full bg-[#141414] shadow-md"
                        />
                    )}
                    {info && (
                        <p className="text-[0.9375rem] break-all text-gray-600 tabular-nums">
                            {source.file.name}, {info.width} × {info.height}, {seconds(info.duration)},{' '}
                            {formatSize(source.file.size)}
                        </p>
                    )}
                    {analysis && crops && !tool.facesFound && (
                        <p role="status" className="theme-fixed bg-marker px-4 py-3 text-ink">
                            No faces were found, so there is nothing to follow. Try a video where people face the camera
                            at least some of the time.
                        </p>
                    )}
                    <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                        <AddFiles
                            dropzone={dropzone}
                            label={dragging ? 'Let go to add it' : 'Choose another video'}
                            disabled={busy}
                        />
                        <DriveLinkImport onFile={(file) => addFiles([file])} />
                    </div>
                </div>

                <div className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8">
                    <fieldset className="space-y-4" disabled={busy}>
                        <legend className="sr-only">Framing</legend>
                        <Setting title="Shape" options={SHAPES} value={settings.shape} onChange={set('shape')} />
                        <Setting
                            title="Distance"
                            options={DISTANCES}
                            value={settings.distance}
                            onChange={set('distance')}
                        />
                        <Setting title="Follow" options={FOLLOWS} value={settings.follow} onChange={set('follow')} />
                        <Setting title="Camera" options={CAMERAS} value={settings.camera} onChange={set('camera')} />
                    </fieldset>

                    <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                        {!modelSaved && (
                            <>
                                <DownloadRows ids={['face']} compact />
                                <p className="text-[0.9375rem] text-gray-600">
                                    Face detection runs on this device. Download it once in Models and engines above; it
                                    is saved for offline use.
                                </p>
                            </>
                        )}
                        {!(analysis && crops) && !busy && (
                            <button
                                type="button"
                                className="btn-primary min-h-12 w-full"
                                disabled={!modelSaved}
                                onClick={() => void tool.findFaces()}
                            >
                                <UserFocus weight="bold" aria-hidden="true" className="size-4" />
                                Find faces
                            </button>
                        )}

                        {progress && (
                            <div className="space-y-2" role="status" aria-live="polite">
                                <p className="text-ink">
                                    {progress.step}{' '}
                                    <span className="text-gray-600 tabular-nums">{progress.percent}%</span>
                                </p>
                                <Progress
                                    value={progress.percent}
                                    className="h-2"
                                    role="progressbar"
                                    aria-label={progress.step}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={progress.percent}
                                />
                                <button type="button" className="btn-secondary w-full" onClick={tool.cancel}>
                                    Cancel
                                </button>
                            </div>
                        )}

                        {problem}

                        {analysis && tool.facesFound && !result && !busy && (
                            <>
                                <button
                                    type="button"
                                    className="btn-primary min-h-12 w-full"
                                    onClick={() => void tool.save()}
                                >
                                    <FilmSlate weight="bold" aria-hidden="true" className="size-4" />
                                    Make framed video
                                </button>
                                <p className="text-[0.9375rem] text-gray-600">
                                    Settings change the preview at once. The video is written when you are happy with
                                    it.
                                </p>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {result && size && (
                    <motion.section
                        key={result.url}
                        className="space-y-4 border-t border-dashed border-gray-300 pt-5"
                        {...REVEAL}
                    >
                        <h2 className="text-xl font-semibold text-ink">Your framed video</h2>
                        <video
                            src={result.url}
                            controls
                            playsInline
                            className="theme-fixed mx-auto max-h-[70vh] max-w-full bg-[#141414] shadow-md"
                        />
                        <p className="text-ink tabular-nums">
                            {size.width} × {size.height}, {formatSize(result.blob.size)}
                        </p>
                        <button type="button" className="btn-primary min-h-12 px-8" onClick={download}>
                            <DownloadSimple weight="bold" aria-hidden="true" className="size-4" />
                            Download MP4
                        </button>
                    </motion.section>
                )}
            </AnimatePresence>
        </div>
    );
}
