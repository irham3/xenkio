'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useDropzone } from '@/lib/file-drop';
import {
    ArrowArcLeft,
    ArrowArcRight,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    Pause,
    Play,
    Plus,
    UploadSimple,
    WarningCircle,
} from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { useAudioEditor } from '../hooks/use-audio-editor';
import { useAnalysis } from '../hooks/use-analysis';
import { usePlayback } from '../hooks/use-playback';
import { FRAMES_PER_PEAK } from '../lib/peaks';
import { setEdge } from '../lib/region';
import { formatTime } from '../lib/time';
import { BusyBar } from './busy-bar';
import { EffectsList } from './effects-list';
import { DownloadRows } from '@/components/tools/download-rows';
import { ExportPanel } from './export-panel';
import { TimeField } from './time-field';
import { Waveform } from './waveform';

export type EditorMode = 'audio' | 'video';

/**
 * Any audio or video type is let through (ffmpeg reads formats the browser cannot). A wildcard listed with
 * extensions would be narrowed to those extensions, so the extensions sit under concrete types instead, for files
 * whose type the system does not know.
 */
const ACCEPT = {
    'audio/*': [],
    'video/*': [],
    'audio/mpeg': ['.mp3'],
    'audio/wav': ['.wav'],
    'audio/mp4': ['.m4a', '.aac'],
    'audio/ogg': ['.ogg', '.oga', '.opus'],
    'audio/flac': ['.flac'],
    'audio/aiff': ['.aif', '.aiff'],
    'video/x-matroska': ['.mkv'],
};
const ACCEPT_ATTR = Object.entries(ACCEPT).flat(2).join(',');

const COPY: Record<EditorMode, { drop: string; formats: string; add: string }> = {
    audio: {
        drop: 'Drop audio or click to choose',
        formats: 'MP3, WAV, M4A, Ogg, Opus, FLAC or WebM, or a video to edit its sound',
        add: 'Add audio to the end',
    },
    video: {
        drop: 'Drop a video or click to choose',
        formats: 'MP4, MOV, WebM or MKV. The sound track is taken out and the picture is ignored',
        add: 'Add another file to the end',
    },
};

const SHORTCUTS = [
    ['Space', 'play or pause'],
    ['I', 'start selection here'],
    ['O', 'end selection here'],
    ['← →', 'move 1 s (Shift: 0.1 s)'],
    ['Delete', 'cut selection'],
    ['Ctrl Z', 'undo'],
];

/** Keys typed into a field or a control's own keys never trigger editor shortcuts. */
function ownsKey(target: EventTarget | null, key: string): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.closest('input, textarea, select, [contenteditable="true"]')) return true;
    if (target.closest('[role="slider"]:not([data-waveform])')) return true;
    // A focused button also swallows Delete and Backspace, so they never cut audio by accident
    return [' ', 'Enter', 'Delete', 'Backspace'].includes(key) && !!target.closest('button, a, summary, label');
}

/** Time readout that follows playback every frame without re-rendering the editor. */
function PositionReadout({
    playing,
    playhead,
    position,
}: {
    playing: boolean;
    playhead: number;
    position: () => number | null;
}) {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        element.textContent = formatTime(playhead);
        if (!playing) return;
        let frame = requestAnimationFrame(function tick() {
            const time = position();
            if (time !== null) element.textContent = formatTime(time);
            frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, [playing, playhead, position]);
    return <span ref={ref} />;
}

/** Audio editor: open, cut, shape and export sound entirely in the browser. */
export function AudioEditor({ mode = 'audio' }: { mode?: EditorMode }) {
    const editor = useAudioEditor();
    const { pcm, duration, selection, playhead, busy, edits } = editor;
    const analysis = useAnalysis(pcm);
    const peaks = analysis?.peaks ?? null;
    const shortcutsId = useId();
    const [viewWidth, setViewWidth] = useState(0);
    const [zoom, setZoom] = useState(1);
    const addInputRef = useRef<HTMLInputElement>(null);
    const copy = COPY[mode];

    const playback = usePlayback(pcm, editor.setPlayhead);
    useLeaveGuard(busy !== null, editor.cancel);

    // Unsaved edits: let the browser ask before the tab closes
    useEffect(() => {
        if (!editor.unsaved) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [editor.unsaved]);

    const onDrop = useCallback((files: File[]) => void editor.addFiles(files), [editor]);
    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        accept: ACCEPT,
        multiple: true,
        noClick: true,
        noKeyboard: true,
        disabled: busy !== null,
        onDropRejected: () => editor.setError('That file type is not supported. Choose an audio file or a video.'),
    });

    const fitScale = duration > 0 && viewWidth > 0 ? viewWidth / duration : 1;
    const maxZoom = pcm ? Math.max(1, pcm.sampleRate / FRAMES_PER_PEAK / fitScale) : 1;
    const pxPerSecond = fitScale * Math.min(zoom, maxZoom);

    const togglePlay = useCallback(() => {
        if (!pcm) return;
        if (playback.playing) {
            playback.stop();
            return;
        }
        if (selection) {
            const inside = playhead >= selection.start && playhead < selection.end - 0.01;
            playback.play(inside ? playhead : selection.start, selection.end);
        } else {
            playback.play(playhead >= duration - 0.01 ? 0 : playhead);
        }
    }, [pcm, playback, selection, playhead, duration]);

    const seek = useCallback(
        (time: number) => {
            const clamped = Math.max(0, Math.min(duration, time));
            if (playback.playing) playback.play(clamped, selection?.end);
            editor.setPlayhead(clamped);
        },
        [duration, playback, selection, editor],
    );

    const currentTime = useCallback(() => playback.position() ?? playhead, [playback, playhead]);

    const handleKey = useCallback(
        (event: KeyboardEvent | ReactKeyboardEvent) => {
            if (!pcm || busy) return;
            const mod = event.ctrlKey || event.metaKey;
            const key = event.key;
            if (mod && key.toLowerCase() === 'z') {
                event.preventDefault();
                if (event.shiftKey) editor.redo();
                else editor.undo();
                return;
            }
            if (mod && key.toLowerCase() === 'y') {
                event.preventDefault();
                editor.redo();
                return;
            }
            if (mod || event.altKey) return;
            const step = event.shiftKey ? 0.1 : 1;
            switch (key) {
                case ' ':
                    togglePlay();
                    break;
                case 'i':
                case 'I':
                    editor.setSelection((region) => setEdge(region, 'start', currentTime(), duration));
                    break;
                case 'o':
                case 'O':
                    editor.setSelection((region) => setEdge(region, 'end', currentTime(), duration));
                    break;
                case 'ArrowLeft':
                    seek(currentTime() - step);
                    break;
                case 'ArrowRight':
                    seek(currentTime() + step);
                    break;
                case 'Home':
                    seek(0);
                    break;
                case 'End':
                    seek(duration);
                    break;
                case 'Delete':
                case 'Backspace':
                    if (!selection) return;
                    edits.cut();
                    break;
                case 'Escape':
                    if (!selection) return;
                    editor.setSelection(null);
                    break;
                default:
                    return;
            }
            event.preventDefault();
        },
        [pcm, busy, editor, togglePlay, currentTime, duration, seek, selection, edits],
    );

    useEffect(() => {
        if (!pcm) return;
        const listener = (event: KeyboardEvent) => {
            if (event.defaultPrevented || ownsKey(event.target, event.key)) return;
            // The waveform handles its own keys
            if (event.target instanceof HTMLElement && event.target.closest('[data-waveform]')) return;
            handleKey(event);
        };
        document.addEventListener('keydown', listener);
        return () => document.removeEventListener('keydown', listener);
    }, [pcm, handleKey]);

    const sourceName = editor.sources[0]?.name ?? 'audio';
    const fileLabel = editor.sources.length > 1 ? `${sourceName} and ${editor.sources.length - 1} more` : sourceName;

    return (
        <div {...getRootProps({ className: 'relative w-full space-y-6 outline-none' })}>
            <input {...getInputProps()} aria-label="Choose audio or video files" />
            {isDragActive && pcm && (
                <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-3xl border-2 border-dashed border-primary bg-primary-50/90">
                    <p className="text-base font-semibold text-ink">Drop to add after the current audio</p>
                </div>
            )}

            {!pcm ? (
                <section aria-labelledby="audio-open-heading" className="space-y-4">
                    <StepHeading step={1}>
                        <span id="audio-open-heading">{mode === 'video' ? 'Choose a video' : 'Choose audio'}</span>
                    </StepHeading>
                    <div
                        className={cn(
                            'dropzone flex cursor-pointer flex-col items-center justify-center gap-3 p-8 text-center sm:p-16',
                            isDragActive && 'border-primary bg-primary-100',
                            busy && 'pointer-events-none opacity-60',
                        )}
                        onClick={open}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                open();
                            }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-describedby="audio-open-formats"
                    >
                        <UploadSimple className="size-8 text-brand" weight="bold" aria-hidden="true" />
                        <p className="text-base font-semibold text-ink">{isDragActive ? 'Drop to open' : copy.drop}</p>
                        <p id="audio-open-formats" className="max-w-md text-sm text-gray-600">
                            {copy.formats}. The file stays on this device.
                        </p>
                    </div>
                    <DriveLinkImport onFile={(file) => void editor.addFiles([file])} disabled={busy !== null} />
                </section>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-gray-200 pb-4">
                    <div className="min-w-0 space-y-1">
                        <StepHeading step={1}>{mode === 'video' ? 'Video' : 'Audio'}</StepHeading>
                        <p className="flex flex-wrap items-baseline gap-x-2 pl-9.5 text-sm text-gray-600">
                            <span className="min-w-0 truncate font-medium text-ink">{fileLabel}</span>
                            <span className="font-mono tabular-nums">
                                {formatTime(duration)} · {pcm.channels.length === 1 ? 'mono' : 'stereo'} ·{' '}
                                {(pcm.sampleRate / 1000).toFixed(1)} kHz
                            </span>
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="gap-2"
                            onClick={() => addInputRef.current?.click()}
                            disabled={busy !== null}
                        >
                            <Plus className="size-4" weight="bold" aria-hidden="true" />
                            {copy.add}
                        </Button>
                        <Button type="button" variant="outline" onClick={editor.close} disabled={busy !== null}>
                            Close file
                        </Button>
                    </div>
                    <input
                        ref={addInputRef}
                        type="file"
                        multiple
                        accept={ACCEPT_ATTR}
                        className="sr-only"
                        tabIndex={-1}
                        aria-hidden="true"
                        onChange={(event) => {
                            const files = Array.from(event.target.files ?? []);
                            event.target.value = '';
                            void editor.addFiles(files);
                        }}
                    />
                </div>
            )}

            {editor.needsEngine && (
                <div className="panel p-4">
                    <DownloadRows ids={['ffmpeg']} />
                    <p className="mt-2 text-xs text-gray-600">
                        Download the engine under Models and engines above, then add the file again.
                    </p>
                </div>
            )}

            {editor.error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-lg border border-error-600/40 bg-surface p-3 text-sm text-ink"
                >
                    <WarningCircle className="mt-0.5 size-5 shrink-0 text-error-600" weight="bold" aria-hidden="true" />
                    <p className="min-w-0 flex-1">{editor.error}</p>
                    <button
                        type="button"
                        onClick={() => editor.setError(null)}
                        className="min-h-11 shrink-0 px-2 font-medium text-primary-800 rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {busy?.task === 'open' && <BusyBar busy={busy} onCancel={editor.cancel} />}

            {pcm && (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
                    <section aria-labelledby="audio-edit-heading" className="panel min-w-0 space-y-4 p-4 sm:p-5">
                        <StepHeading step={2}>
                            <span id="audio-edit-heading">Edit</span>
                        </StepHeading>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                onClick={togglePlay}
                                variant="outline"
                                className="w-28 gap-2"
                                aria-label={playback.playing ? 'Pause' : selection ? 'Play selection' : 'Play'}
                            >
                                {playback.playing ? (
                                    <Pause className="size-4" weight="bold" aria-hidden="true" />
                                ) : (
                                    <Play className="size-4" weight="bold" aria-hidden="true" />
                                )}
                                {playback.playing ? 'Pause' : 'Play'}
                            </Button>
                            <p className="font-mono text-sm tabular-nums text-ink" aria-live="off">
                                <PositionReadout
                                    playing={playback.playing}
                                    playhead={playhead}
                                    position={playback.position}
                                />
                                <span className="text-gray-600"> / {formatTime(duration)}</span>
                            </p>
                            <div className="ml-auto flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    aria-label="Zoom out"
                                    disabled={zoom <= 1}
                                    onClick={() => setZoom((z) => Math.max(1, z / 2))}
                                >
                                    <MagnifyingGlassMinus className="size-4" weight="bold" aria-hidden="true" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    aria-label="Zoom in"
                                    disabled={zoom >= maxZoom}
                                    onClick={() => setZoom((z) => Math.min(maxZoom, z * 2))}
                                >
                                    <MagnifyingGlassPlus className="size-4" weight="bold" aria-hidden="true" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    aria-label="Undo"
                                    disabled={!editor.canUndo || busy !== null}
                                    onClick={editor.undo}
                                >
                                    <ArrowArcLeft className="size-4" weight="bold" aria-hidden="true" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    aria-label="Redo"
                                    disabled={!editor.canRedo || busy !== null}
                                    onClick={editor.redo}
                                >
                                    <ArrowArcRight className="size-4" weight="bold" aria-hidden="true" />
                                </Button>
                            </div>
                        </div>

                        <Waveform
                            peaks={peaks}
                            duration={duration}
                            sampleRate={pcm.sampleRate}
                            pxPerSecond={pxPerSecond}
                            selection={selection}
                            playhead={playhead}
                            livePosition={playback.position}
                            playing={playback.playing}
                            onSeek={seek}
                            onSelect={editor.setSelection}
                            onWidth={setViewWidth}
                            onKeyDown={(event) => handleKey(event)}
                            height={168}
                            describedBy={shortcutsId}
                        />

                        <ul
                            id={shortcutsId}
                            className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-gray-600 pointer-coarse:hidden"
                            aria-label="Keyboard shortcuts"
                        >
                            {SHORTCUTS.map(([keys, action]) => (
                                <li key={keys} className="flex items-center gap-1.5">
                                    <kbd className="rounded border border-gray-300 bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink">
                                        {keys}
                                    </kbd>
                                    {action}
                                </li>
                            ))}
                        </ul>

                        {busy?.task === 'edit' && <BusyBar busy={busy} onCancel={editor.cancel} />}

                        <fieldset disabled={busy !== null} className="min-w-0 space-y-4 disabled:opacity-60">
                            <legend className="sr-only">Selection and edits</legend>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                                <TimeField
                                    label="Selection start"
                                    value={selection?.start ?? null}
                                    max={duration}
                                    onCommit={(time) => editor.setSelection((r) => setEdge(r, 'start', time, duration))}
                                />
                                <TimeField
                                    label="Selection end"
                                    value={selection?.end ?? null}
                                    max={duration}
                                    onCommit={(time) => editor.setSelection((r) => setEdge(r, 'end', time, duration))}
                                />
                                <p className="col-span-2 text-xs text-gray-600 sm:col-span-1 sm:pb-3">
                                    {selection ? (
                                        <>
                                            Length{' '}
                                            <span className="font-mono tabular-nums text-ink">
                                                {formatTime(selection.end - selection.start)}
                                            </span>
                                        </>
                                    ) : (
                                        'Drag on the waveform or type times'
                                    )}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button type="button" variant="outline" disabled={!selection} onClick={edits.trim}>
                                    Keep selection
                                </Button>
                                <Button type="button" variant="outline" disabled={!selection} onClick={edits.cut}>
                                    Cut selection
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={!selection}
                                    onClick={() => editor.setSelection(null)}
                                >
                                    Clear selection
                                </Button>
                            </div>

                            <EffectsList
                                hasSelection={selection !== null}
                                isMono={pcm.channels.length === 1}
                                duration={duration}
                                onFadeIn={edits.fadeIn}
                                onFadeOut={edits.fadeOut}
                                onGain={edits.gain}
                                onDenoise={() => void edits.denoise()}
                                onPodcast={() => void edits.podcast()}
                                onReverb={(preset) => void edits.reverb(preset)}
                                onNormalize={(target) => void edits.normalize(target)}
                                onSpeed={(rate) => void edits.speed(rate)}
                                onRemoveSilence={edits.removeSilence}
                                onMono={edits.mono}
                                onReverse={edits.reverse}
                            />
                        </fieldset>
                    </section>

                    <div className="lg:sticky lg:top-24">
                        <ExportPanel
                            step={3}
                            pcm={pcm}
                            sourceName={sourceName}
                            before={editor.before}
                            loudness={analysis ? analysis.loudness : undefined}
                            busy={busy}
                            onCancel={editor.cancel}
                            defaultFormat="mp3"
                            onExport={editor.exportAudio}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
