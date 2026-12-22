'use client';

import { StartSheet } from '@/components/tools/start-sheet';
import { VideoEditorScene } from './video-editor-scene';
import { useId, useMemo, type RefObject } from 'react';
import type { useDropzone } from '@/lib/file-drop';
import { ArrowUUpLeft, ArrowUUpRight } from '@phosphor-icons/react/dist/ssr';
import { Switch } from '@/components/ui/switch';
import { MIN_CUT } from '../hooks/use-edit-actions';
import type { useHistory } from '../hooks/use-history';
import { formatSize } from '../lib/messages';
import { planLossless } from '../lib/plan';
import { formatTime } from '../lib/time';
import type { Edit, SourceInfo } from '../types';
import { IconButton, TimeField } from './controls';
import { Preview, type PreviewHandle } from './preview';
import { Timeline } from './timeline';

const SHORTCUTS: [string, string][] = [
    ['Space or K', 'Play or pause'],
    ['I', 'Set the in point at the playhead'],
    ['O', 'Set the out point at the playhead'],
    ['Left and Right', 'Step one frame'],
    ['Shift + Left and Right', 'Jump one second'],
    ['Alt + arrow keys', 'Resize the crop box while it has focus'],
    ['Ctrl or ⌘ + Z', 'Undo'],
    ['Ctrl or ⌘ + Shift + Z', 'Redo'],
];

interface OpenScreenProps {
    dropzone: ReturnType<typeof useDropzone>;
    opening: boolean;
    openError: string | null;
    onFile: (file: File) => void;
}

/** Shown before a video is open: the start sheet and any error. */
export function OpenScreen({ dropzone, opening, openError, onFile }: OpenScreenProps) {
    return (
        <div className="space-y-4">
            <StartSheet
                dropzone={dropzone}
                title={opening ? 'Opening the video' : 'Drop a video here'}
                hint="MP4, MOV, WebM or MKV. It stays on this device"
                action="Choose a video"
                inputLabel="Video file"
                onFiles={([file]) => file && onFile(file)}
                sample={{ label: 'Try a short sample video', files: ['video'] }}
                disabled={opening}
                scene={<VideoEditorScene />}
            />
            {openError && (
                <p role="alert" className="text-[0.9375rem] text-red-700">
                    {openError}
                </p>
            )}
        </div>
    );
}

interface VideoSectionProps {
    info: SourceInfo;
    src: string;
    edit: Edit;
    current: number;
    onTime: (time: number) => void;
    onCrop: (crop: NonNullable<Edit['crop']>) => void;
    previewRef: RefObject<PreviewHandle | null>;
    history: ReturnType<typeof useHistory<Edit>>;
    exporting: boolean;
    browse: ReturnType<typeof useDropzone>['open'];
}

export function VideoSection({
    info,
    src,
    edit,
    current,
    onTime,
    onCrop,
    previewRef,
    history,
    exporting,
    browse,
}: VideoSectionProps) {
    return (
        <section className="space-y-4" aria-labelledby="step-video">
            <h2 id="step-video" className="sr-only">
                Video
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 text-gray-600">
                    <span className="font-medium break-all text-ink">{info.name}</span>
                    <span className="block tabular-nums">
                        {formatSize(info.size)}, {info.width}×{info.height}, {formatTime(info.duration)}
                    </span>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                    <IconButton
                        label="Undo"
                        shortcut="Control+Z"
                        onClick={history.undo}
                        disabled={!history.canUndo || exporting}
                    >
                        <ArrowUUpLeft weight="bold" className="size-4" />
                    </IconButton>
                    <IconButton
                        label="Redo"
                        shortcut="Control+Shift+Z"
                        onClick={history.redo}
                        disabled={!history.canRedo || exporting}
                    >
                        <ArrowUUpRight weight="bold" className="size-4" />
                    </IconButton>
                    <button type="button" onClick={browse} disabled={exporting} className="btn-secondary">
                        Choose another video
                    </button>
                </div>
            </div>
            <Preview
                ref={previewRef}
                src={src}
                info={info}
                edit={edit}
                current={current}
                onTime={onTime}
                onCrop={onCrop}
            />
        </section>
    );
}

interface CutSectionProps {
    info: SourceInfo;
    edit: Edit;
    current: number;
    thumbnails: string[];
    previewRef: RefObject<PreviewHandle | null>;
    setCut: (start: number, end: number) => void;
    setIn: (time: number) => boolean;
    setOut: (time: number) => boolean;
    onExact: (exact: boolean) => void;
}

export function CutSection({
    info,
    edit,
    current,
    thumbnails,
    previewRef,
    setCut,
    setIn,
    setOut,
    onExact,
}: CutSectionProps) {
    const plan = useMemo(() => planLossless(info, edit), [info, edit]);

    /** Shows the frame at a time that was just typed in. */
    const seekAfter = (ok: boolean, time: number) => {
        if (ok) previewRef.current?.seek(time);
        return ok;
    };

    return (
        <section className="space-y-5 border-t border-dashed border-gray-300 pt-5" aria-labelledby="step-cut">
            <h2 id="step-cut" className="text-xl font-semibold text-ink">
                Cut
            </h2>
            <Timeline
                duration={info.duration}
                start={edit.start}
                end={edit.end}
                current={current}
                losslessStart={plan.start}
                thumbnails={thumbnails}
                minLength={MIN_CUT}
                onChange={setCut}
                onSeek={(time) => previewRef.current?.seek(time)}
            />
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-end gap-2">
                    <TimeField label="In" value={edit.start} onCommit={(time) => seekAfter(setIn(time), time)} />
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setIn(current)}
                        aria-keyshortcuts="I"
                    >
                        Set in
                    </button>
                </div>
                <div className="flex items-end gap-2">
                    <TimeField label="Out" value={edit.end} onCommit={(time) => seekAfter(setOut(time), time)} />
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setOut(current)}
                        aria-keyshortcuts="O"
                    >
                        Set out
                    </button>
                </div>
            </div>
            <CutStatus info={info} edit={edit} onExact={onExact} />
        </section>
    );
}

export function ShortcutsHelp() {
    return (
        <details className="hidden border-t border-dashed border-gray-300 pt-3 md:block">
            <summary className="min-h-11 cursor-pointer content-center font-medium text-ink">
                Keyboard shortcuts
            </summary>
            <dl className="mt-2">
                {SHORTCUTS.map(([keys, action]) => (
                    <div
                        key={keys}
                        className="flex justify-between gap-4 border-b border-dashed border-gray-200 py-2 last:border-0"
                    >
                        <dt>
                            <kbd className="rounded border border-gray-300 bg-washi px-1.5 py-0.5 font-mono text-[0.9375rem]">
                                {keys}
                            </kbd>
                        </dt>
                        <dd className="text-right text-gray-600">{action}</dd>
                    </div>
                ))}
            </dl>
        </details>
    );
}

/** Says whether the cut is lossless and where it really starts. */
function CutStatus({ info, edit, onExact }: { info: SourceInfo; edit: Edit; onExact: (exact: boolean) => void }) {
    const plan = planLossless(info, edit);
    const exactId = useId();
    const canBeLossless = plan.start !== null || edit.exact;
    const shift = plan.start !== null ? plan.start - edit.start : 0;
    return (
        <div className="space-y-2">
            {plan.start !== null ? (
                <p className="text-[0.9375rem] text-ink">
                    <span className="font-medium">Lossless</span>, nearest keyframe at{' '}
                    <span className="font-mono tabular-nums">{formatTime(plan.start)}</span>
                    {Math.abs(shift) >= 0.05 && (
                        <span className="text-gray-600">
                            {' '}
                            ({Math.abs(shift).toFixed(1)} s {shift < 0 ? 'earlier' : 'later'} than your in point)
                        </span>
                    )}
                    . Instant, with the original quality.
                </p>
            ) : (
                <p className="text-[0.9375rem] text-ink">
                    <span className="font-medium">Re-encode.</span> <span className="text-gray-600">{plan.reason}</span>
                </p>
            )}
            {canBeLossless && (
                <label
                    htmlFor={exactId}
                    className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-[0.9375rem] text-gray-600"
                >
                    Exact cut (re-encode) for a frame-accurate start
                    <Switch id={exactId} checked={edit.exact} onCheckedChange={onExact} />
                </label>
            )}
        </div>
    );
}
