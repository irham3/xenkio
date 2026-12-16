'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import {
    ArrowClockwise,
    ArrowCounterClockwise,
    ArrowUUpLeft,
    ArrowUUpRight,
    DownloadSimple,
    FlipHorizontal,
    FlipVertical,
    Image as ImageIcon,
    SpeakerSimpleSlash,
    UploadSimple,
} from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { DriveLinkImport } from '@/components/shared';
import { StepHeading } from '@/components/tools/step-heading';
import { save } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { MissingDownloadError } from '@/lib/downloads';
import { useWakeLock } from '@/features/video-compressor/hooks/use-wake-lock';
import { useHistory } from '../hooks/use-history';
import { ASPECTS, centeredCrop, type AspectId } from '../lib/crop';
import { contactSheet, exportVideo, filmstrip, grabFrame, probe } from '../lib/media';
import {
    activeCrop,
    editFrame,
    hasChanges,
    initialEdit,
    outputDimensions,
    outputDuration,
    planLossless,
} from '../lib/plan';
import { fileTimeLabel, formatTime, parseTime } from '../lib/time';
import { SPEEDS, type Edit, type ExportResult, type Rotation, type SourceInfo } from '../types';
import { Preview, type PreviewHandle } from './preview';
import { Timeline } from './timeline';

const ACCEPT = { 'video/*': ['.mp4', '.m4v', '.mov', '.webm', '.mkv'] };
const SHEET_SIZES = [6, 9, 12, 16];
const MIN_CUT = 0.1;

const BLANK: Edit = {
    start: 0,
    end: 0,
    crop: null,
    aspect: 'free',
    rotation: 0,
    flipH: false,
    flipV: false,
    speed: 1,
    volume: 1,
    muted: false,
    resize: null,
    format: 'mp4',
    exact: false,
};

function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const units = ['KB', 'MB', 'GB'];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${value.toFixed(value < 10 ? 2 : 1)} ${units[unit]}`;
}

function formatTaken(ms: number): string {
    return ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`;
}

const stemOf = (name: string) => name.replace(/\.[^/.]+$/, '') || 'video';

/** Chip used for small choices (aspect, speed, size, format). */
function Chip({
    active,
    onClick,
    children,
    disabled,
    label,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
    disabled?: boolean;
    label?: string;
}) {
    return (
        <button
            type="button"
            aria-pressed={active}
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'min-h-11 min-w-11 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45',
                active
                    ? 'border-(--color-solid) bg-solid text-white'
                    : 'border-gray-300 bg-surface text-ink hover:bg-washi-deep',
            )}
        >
            {children}
        </button>
    );
}

function IconButton({
    label,
    onClick,
    children,
    disabled,
    shortcut,
    pressed,
}: {
    label: string;
    onClick: () => void;
    children: React.ReactNode;
    disabled?: boolean;
    shortcut?: string;
    pressed?: boolean;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            title={shortcut ? `${label} (${shortcut})` : label}
            aria-keyshortcuts={shortcut}
            aria-pressed={pressed}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'grid size-11 place-items-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45',
                pressed
                    ? 'border-(--color-solid) bg-solid text-white'
                    : 'border-gray-300 bg-surface text-ink hover:bg-washi-deep',
            )}
        >
            {children}
        </button>
    );
}

/** In or out time typed as text; applied on Enter or when the field loses focus. */
function TimeField({ label, value, onCommit }: { label: string; value: number; onCommit: (time: number) => boolean }) {
    const id = useId();
    const [draft, setDraft] = useState<string | null>(null);
    const [invalid, setInvalid] = useState(false);
    const commit = () => {
        if (draft === null) return;
        const parsed = parseTime(draft);
        const ok = parsed !== null && onCommit(parsed);
        setInvalid(!ok);
        if (ok) setDraft(null);
    };
    return (
        <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor={id} className="text-sm font-medium text-ink">
                {label}
            </label>
            <input
                id={id}
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={draft ?? formatTime(value, 2)}
                aria-invalid={invalid}
                aria-describedby={invalid ? `${id}-error` : undefined}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') commit();
                    if (event.key === 'Escape') {
                        setDraft(null);
                        setInvalid(false);
                    }
                }}
                className="field font-mono tabular-nums aria-invalid:border-red-600"
            />
            {invalid && (
                <p id={`${id}-error`} role="alert" className="text-xs text-red-700">
                    Type a time inside the video, like 1:05.5
                </p>
            )}
        </div>
    );
}

type ExportState =
    | { status: 'idle' }
    | { status: 'running'; progress: number }
    | { status: 'done'; result: ExportResult; url: string }
    | { status: 'error'; message: string; needsEngine: boolean };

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

export function VideoEditor() {
    const [file, setFile] = useState<File | null>(null);
    const [info, setInfo] = useState<SourceInfo | null>(null);
    const [src, setSrc] = useState<string | null>(null);
    const [opening, setOpening] = useState(false);
    const [openError, setOpenError] = useState<string | null>(null);
    const [thumbnails, setThumbnails] = useState<string[]>([]);
    const [current, setCurrent] = useState(0);
    const [exportState, setExportState] = useState<ExportState>({ status: 'idle' });
    const [sheetSize, setSheetSize] = useState(9);
    const [frameBusy, setFrameBusy] = useState<'frame' | 'sheet' | null>(null);
    const history = useHistory<Edit>(BLANK);
    const edit = history.value;
    const previewRef = useRef<PreviewHandle>(null);
    const abortRef = useRef<AbortController | null>(null);
    const volumeId = useId();

    const exporting = exportState.status === 'running';
    useLeaveGuard(exporting, () => abortRef.current?.abort());
    useWakeLock(exporting);

    const openCount = useRef(0);
    const open = useCallback(async (next: File) => {
        const request = ++openCount.current;
        abortRef.current?.abort();
        setOpening(true);
        setOpenError(null);
        setThumbnails([]);
        try {
            const probed = await probe(next);
            // A later pick wins over one that is still being read
            if (request !== openCount.current) return;
            setFile(next);
            setInfo(probed);
            setSrc((old) => {
                if (old) URL.revokeObjectURL(old);
                return URL.createObjectURL(next);
            });
            history.reset(initialEdit(probed));
            setCurrent(0);
            setExportState({ status: 'idle' });
        } catch (err) {
            if (request !== openCount.current) return;
            console.error(err);
            setOpenError(
                friendly(
                    err instanceof Error ? err.message : '',
                    'This video could not be opened. Try an MP4, MOV, WebM or MKV file, or convert it to MP4 first.',
                ),
            );
        } finally {
            if (request === openCount.current) setOpening(false);
        }
        // history.reset is stable
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Filmstrip for the timeline, drawn in the background after the video opens
    useEffect(() => {
        if (!file) return;
        const controller = new AbortController();
        filmstrip(file, 12, 64, controller.signal)
            .then((urls) => {
                if (!controller.signal.aborted) setThumbnails(urls);
            })
            .catch(() => undefined);
        return () => controller.abort();
    }, [file]);

    useEffect(
        () => () => {
            if (src) URL.revokeObjectURL(src);
        },
        [src],
    );

    // A finished export goes stale as soon as the edit changes
    const resultUrl = exportState.status === 'done' ? exportState.url : null;
    useEffect(() => {
        if (!resultUrl) return;
        return () => URL.revokeObjectURL(resultUrl);
    }, [resultUrl]);
    const editKey = JSON.stringify(edit);
    const exportedKey = useRef<string | null>(null);
    useEffect(() => {
        if (exportedKey.current !== null && exportedKey.current !== editKey) {
            exportedKey.current = null;
            setExportState((state) =>
                state.status === 'done' || state.status === 'error' ? { status: 'idle' } : state,
            );
        }
    }, [editKey]);

    const {
        getRootProps,
        getInputProps,
        isDragActive,
        open: browse,
    } = useDropzone({
        accept: ACCEPT,
        multiple: false,
        // The dropzone box and the buttons open the picker themselves
        noClick: true,
        noKeyboard: true,
        disabled: exporting || opening,
        onDropAccepted: ([dropped]) => void open(dropped),
        onDropRejected: () => toast.error('Choose an MP4, MOV, WebM or MKV video.'),
    });

    const update = history.update;
    const plan = useMemo(() => (info ? planLossless(info, edit) : null), [info, edit]);

    const setCut = useCallback((start: number, end: number) => update((e) => ({ ...e, start, end }), 'cut'), [update]);

    const setIn = useCallback(
        (time: number) => {
            if (!info) return false;
            if (time < 0 || time > edit.end - MIN_CUT) return false;
            update((e) => ({ ...e, start: time }));
            return true;
        },
        [info, edit.end, update],
    );
    const setOut = useCallback(
        (time: number) => {
            if (!info) return false;
            if (time > info.duration + 0.001 || time < edit.start + MIN_CUT) return false;
            update((e) => ({ ...e, end: Math.min(time, info.duration) }));
            return true;
        },
        [info, edit.start, update],
    );

    /** Shows the frame at a time that was just typed in. */
    const seekAfter = (ok: boolean, time: number) => {
        if (ok) previewRef.current?.seek(time);
        return ok;
    };

    const chooseAspect = (aspect: AspectId | 'none') => {
        if (!info) return;
        update((e) => {
            if (aspect === 'none') return { ...e, crop: null, aspect: 'free' };
            const ratio = ASPECTS.find((a) => a.id === aspect)?.ratio ?? null;
            return { ...e, aspect, crop: centeredCrop(editFrame(info, e), ratio) };
        });
    };

    const rotate = (by: 90 | -90) => {
        if (!info) return;
        update((e) => {
            const rotation = ((((e.rotation + by) % 360) + 360) % 360) as Rotation;
            const next = { ...e, rotation };
            // The frame changes shape, so a crop starts over in the new frame
            if (e.crop) {
                const ratio = ASPECTS.find((a) => a.id === e.aspect)?.ratio ?? null;
                next.crop = centeredCrop(editFrame(info, next), ratio);
            }
            return next;
        });
    };

    const runExport = async () => {
        if (!file || !info) return;
        const controller = new AbortController();
        abortRef.current = controller;
        setExportState({ status: 'running', progress: 0 });
        try {
            const result = await exportVideo(file, info, edit, {
                signal: controller.signal,
                onProgress: (ratio) => setExportState({ status: 'running', progress: ratio }),
            });
            exportedKey.current = editKey;
            setExportState({ status: 'done', result, url: URL.createObjectURL(result.blob) });
        } catch (err) {
            if (controller.signal.aborted) {
                setExportState({ status: 'idle' });
                toast('Export cancelled');
                return;
            }
            console.error(err);
            exportedKey.current = editKey;
            const message =
                err instanceof Error && err.message
                    ? err.message
                    : 'The export failed. Try MP4, a smaller size, or another browser.';
            setExportState({
                status: 'error',
                message: friendly(message),
                needsEngine: err instanceof MissingDownloadError,
            });
        } finally {
            if (abortRef.current === controller) abortRef.current = null;
        }
    };

    const saveFrame = async () => {
        if (!file || !info) return;
        setFrameBusy('frame');
        try {
            const blob = await grabFrame(file, current, { edit, info });
            save(blob, `${stemOf(info.name)}-frame-${fileTimeLabel(current)}.png`);
        } catch (err) {
            console.error(err);
            toast.error('Could not save this frame. Move the playhead a little and try again.');
        } finally {
            setFrameBusy(null);
        }
    };

    const saveSheet = async () => {
        if (!file || !info) return;
        setFrameBusy('sheet');
        const mono = getComputedStyle(document.documentElement).getPropertyValue('--font-jetbrains').trim();
        try {
            const blob = await contactSheet(
                file,
                sheetSize,
                { edit, info },
                (ctx, time, x, y, width) => {
                    ctx.fillStyle = '#4a5568';
                    ctx.font = `500 15px ${mono || 'monospace'}`;
                    ctx.textBaseline = 'middle';
                    ctx.textAlign = 'center';
                    ctx.fillText(formatTime(time, 2), x + width / 2, y + 14);
                },
                () => undefined,
            );
            save(blob, `${stemOf(info.name)}-contact-sheet.png`);
        } catch (err) {
            console.error(err);
            toast.error(
                friendly(
                    err instanceof Error ? err.message : '',
                    'Could not make the contact sheet. Try fewer frames.',
                ),
            );
        } finally {
            setFrameBusy(null);
        }
    };

    // Keyboard shortcuts, except while typing in a field
    useEffect(() => {
        if (!info) return;
        const onKey = (event: KeyboardEvent) => {
            const target = event.target instanceof Element ? event.target : null;
            if (exporting || target?.closest('input, textarea, select, video, [contenteditable="true"]')) return;
            const mod = event.metaKey || event.ctrlKey;
            const key = event.key.toLowerCase();
            if (mod && key === 'z') {
                event.preventDefault();
                if (event.shiftKey) history.redo();
                else history.undo();
                return;
            }
            if (mod && key === 'y') {
                event.preventDefault();
                history.redo();
                return;
            }
            if (mod || event.altKey) return;
            if (target?.closest('[role="slider"], [role="group"]') && key.startsWith('arrow')) return;
            if (key === ' ' || key === 'k') {
                if (target?.closest('button, a, [role="slider"]') && key === ' ') return;
                event.preventDefault();
                previewRef.current?.toggle();
            } else if (key === 'i') {
                setIn(current);
            } else if (key === 'o') {
                setOut(current);
            } else if (key === 'arrowleft' || key === 'arrowright') {
                event.preventDefault();
                const direction = key === 'arrowleft' ? -1 : 1;
                if (event.shiftKey) previewRef.current?.seek(current + direction);
                else previewRef.current?.step(direction);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [info, current, exporting, setIn, setOut, history]);

    const onCrop = useCallback((crop: NonNullable<Edit['crop']>) => update((e) => ({ ...e, crop }), 'crop'), [update]);

    const dropzone = (
        <div
            className={cn(
                'dropzone flex cursor-pointer flex-col items-center justify-center gap-4 px-6 py-14 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:py-20',
                opening && 'pointer-events-none opacity-70',
                isDragActive && 'border-primary bg-primary-100',
            )}
            onClick={opening ? undefined : browse}
            onKeyDown={(event) => {
                if (!opening && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    browse();
                }
            }}
            role="button"
            tabIndex={0}
            aria-label="Choose a video"
            aria-disabled={opening}
        >
            <UploadSimple className="size-8 text-brand" weight="bold" />
            <div className="space-y-1">
                <p className="text-lg font-medium text-ink" role="status">
                    {opening
                        ? 'Opening the video'
                        : isDragActive
                          ? 'Drop the video here'
                          : 'Drop a video or click to browse'}
                </p>
                <p className="text-sm text-gray-600">MP4, MOV, WebM or MKV. It stays on this device</p>
            </div>
        </div>
    );

    return (
        <div {...getRootProps({ className: 'relative w-full space-y-6 outline-none', role: undefined, tabIndex: -1 })}>
            <input {...getInputProps()} aria-label="Video file" />
            {isDragActive && file && (
                <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center rounded-3xl border-2 border-dashed border-primary bg-primary-50/90">
                    <p className="text-lg font-medium text-ink">Drop to open this video instead</p>
                </div>
            )}

            {!info || !file || !src ? (
                <div className="space-y-4">
                    {dropzone}
                    {openError && (
                        <p role="alert" className="text-sm text-red-700">
                            {openError}
                        </p>
                    )}
                    <DriveLinkImport onFile={(next) => void open(next)} />
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="min-w-0 space-y-6">
                        <section className="panel space-y-4 p-4 sm:p-6" aria-labelledby="step-video">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <StepHeading step={1} className="min-w-0">
                                    <span id="step-video">Video</span>
                                </StepHeading>
                                <div className="flex items-center gap-2">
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
                                    <Button variant="outline" onClick={browse} disabled={exporting}>
                                        Open another video
                                    </Button>
                                </div>
                            </div>
                            <p className="truncate text-sm text-gray-600">
                                <span className="font-medium text-ink">{info.name}</span>{' '}
                                <span className="font-mono tabular-nums">
                                    {formatSize(info.size)} · {info.width}×{info.height} · {formatTime(info.duration)}
                                </span>
                            </p>
                            <Preview
                                ref={previewRef}
                                src={src}
                                info={info}
                                edit={edit}
                                current={current}
                                onTime={setCurrent}
                                onCrop={onCrop}
                            />
                        </section>

                        <section className="panel space-y-5 p-4 sm:p-6" aria-labelledby="step-cut">
                            <StepHeading step={2}>
                                <span id="step-cut">Cut</span>
                            </StepHeading>
                            <Timeline
                                duration={info.duration}
                                start={edit.start}
                                end={edit.end}
                                current={current}
                                losslessStart={plan?.start ?? null}
                                thumbnails={thumbnails}
                                minLength={MIN_CUT}
                                onChange={setCut}
                                onSeek={(time) => previewRef.current?.seek(time)}
                            />
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="flex items-end gap-2">
                                    <TimeField
                                        label="In"
                                        value={edit.start}
                                        onCommit={(time) => seekAfter(setIn(time), time)}
                                    />
                                    <Button variant="outline" onClick={() => setIn(current)} aria-keyshortcuts="I">
                                        Set in
                                    </Button>
                                </div>
                                <div className="flex items-end gap-2">
                                    <TimeField
                                        label="Out"
                                        value={edit.end}
                                        onCommit={(time) => seekAfter(setOut(time), time)}
                                    />
                                    <Button variant="outline" onClick={() => setOut(current)} aria-keyshortcuts="O">
                                        Set out
                                    </Button>
                                </div>
                            </div>
                            <CutStatus info={info} edit={edit} onExact={(exact) => update((e) => ({ ...e, exact }))} />
                        </section>

                        <details className="panel hidden p-4 text-sm sm:p-6 md:block">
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
                                            <kbd className="rounded border border-gray-300 bg-washi px-1.5 py-0.5 font-mono text-xs">
                                                {keys}
                                            </kbd>
                                        </dt>
                                        <dd className="text-right text-gray-600">{action}</dd>
                                    </div>
                                ))}
                            </dl>
                        </details>
                    </div>

                    <div className="space-y-6">
                        <section className="panel space-y-6 p-4 sm:p-6" aria-labelledby="step-adjust">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <StepHeading step={3}>
                                    <span id="step-adjust">Adjust</span>
                                </StepHeading>
                                <Button
                                    variant="ghost"
                                    onClick={() => update(() => initialEdit(info))}
                                    disabled={exporting || !hasChanges(info, edit)}
                                >
                                    Reset all edits
                                </Button>
                            </div>
                            <fieldset className="space-y-2">
                                <legend className="mb-2 text-sm font-medium text-ink">Crop</legend>
                                <div className="flex flex-wrap gap-2">
                                    <Chip active={edit.crop === null} onClick={() => chooseAspect('none')}>
                                        None
                                    </Chip>
                                    {ASPECTS.map((aspect) => (
                                        <Chip
                                            key={aspect.id}
                                            active={edit.crop !== null && edit.aspect === aspect.id}
                                            onClick={() => chooseAspect(aspect.id)}
                                        >
                                            {aspect.label}
                                        </Chip>
                                    ))}
                                </div>
                                {edit.crop && (
                                    <p className="text-xs text-gray-600">
                                        Drag the box on the video. With it focused, the arrow keys move it and Alt with
                                        the arrow keys resizes it.{' '}
                                        <span className="font-mono tabular-nums">
                                            {edit.crop.width}×{edit.crop.height}
                                        </span>
                                    </p>
                                )}
                            </fieldset>

                            <div className="border-t border-dashed border-gray-200 pt-5">
                                <fieldset className="space-y-2">
                                    <legend className="mb-2 text-sm font-medium text-ink">Rotate and flip</legend>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <IconButton label="Rotate left" onClick={() => rotate(-90)}>
                                            <ArrowCounterClockwise weight="bold" className="size-4" />
                                        </IconButton>
                                        <IconButton label="Rotate right" onClick={() => rotate(90)}>
                                            <ArrowClockwise weight="bold" className="size-4" />
                                        </IconButton>
                                        <IconButton
                                            label="Flip horizontally"
                                            pressed={edit.flipH}
                                            onClick={() => update((e) => ({ ...e, flipH: !e.flipH }))}
                                        >
                                            <FlipHorizontal weight="bold" className="size-4" />
                                        </IconButton>
                                        <IconButton
                                            label="Flip vertically"
                                            pressed={edit.flipV}
                                            onClick={() => update((e) => ({ ...e, flipV: !e.flipV }))}
                                        >
                                            <FlipVertical weight="bold" className="size-4" />
                                        </IconButton>
                                        {edit.rotation !== 0 && (
                                            <span className="font-mono text-sm tabular-nums text-gray-600">
                                                {edit.rotation}°
                                            </span>
                                        )}
                                    </div>
                                </fieldset>
                            </div>

                            <div className="border-t border-dashed border-gray-200 pt-5">
                                <fieldset className="space-y-2">
                                    <legend className="mb-2 text-sm font-medium text-ink">Speed</legend>
                                    <div className="flex flex-wrap gap-2">
                                        {SPEEDS.map((speed) => (
                                            <Chip
                                                key={speed}
                                                active={edit.speed === speed}
                                                onClick={() => update((e) => ({ ...e, speed }))}
                                            >
                                                <span className="font-mono tabular-nums">{speed}×</span>
                                            </Chip>
                                        ))}
                                    </div>
                                    {edit.speed !== 1 && (
                                        <p className="text-xs text-gray-600">Sound keeps its pitch.</p>
                                    )}
                                </fieldset>
                            </div>

                            <div className="space-y-3 border-t border-dashed border-gray-200 pt-5">
                                <div className="flex items-center justify-between gap-3">
                                    <span id={volumeId} className="text-sm font-medium text-ink">
                                        Volume
                                    </span>
                                    <span className="font-mono text-sm tabular-nums text-gray-600">
                                        {edit.muted ? 'Muted' : `${Math.round(edit.volume * 100)}%`}
                                    </span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <IconButton
                                        label="Mute"
                                        pressed={edit.muted}
                                        disabled={!info.hasAudio}
                                        onClick={() => update((e) => ({ ...e, muted: !e.muted }))}
                                    >
                                        <SpeakerSimpleSlash weight="bold" className="size-4" />
                                    </IconButton>
                                    <Slider
                                        aria-labelledby={volumeId}
                                        min={0}
                                        max={200}
                                        step={5}
                                        disabled={edit.muted || !info.hasAudio}
                                        value={[Math.round(edit.volume * 100)]}
                                        onValueChange={([value]) =>
                                            update((e) => ({ ...e, volume: value / 100 }), 'volume')
                                        }
                                    />
                                </div>
                                {!info.hasAudio && <p className="text-xs text-gray-600">This video has no sound.</p>}
                            </div>
                        </section>

                        <ExportPanel
                            info={info}
                            edit={edit}
                            state={exportState}
                            onUpdate={(change) => update(change)}
                            onExport={() => void runExport()}
                            onCancel={() => abortRef.current?.abort()}
                            onRetry={() => setExportState({ status: 'idle' })}
                        />

                        <section className="panel space-y-4 p-4 sm:p-6" aria-labelledby="step-frames">
                            <StepHeading step={5}>
                                <span id="step-frames">Frames</span>
                            </StepHeading>
                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => void saveFrame()}
                                disabled={frameBusy !== null}
                            >
                                <ImageIcon weight="bold" className="mr-2 size-4" />
                                {frameBusy === 'frame' ? 'Saving frame' : `Save frame at ${formatTime(current, 2)}`}
                            </Button>
                            <div className="space-y-2">
                                <p id={`${volumeId}-sheet`} className="text-sm font-medium text-ink">
                                    Contact sheet of the cut
                                </p>
                                <div
                                    className="flex flex-wrap items-center gap-2"
                                    role="group"
                                    aria-labelledby={`${volumeId}-sheet`}
                                >
                                    {SHEET_SIZES.map((size) => (
                                        <Chip
                                            key={size}
                                            active={sheetSize === size}
                                            onClick={() => setSheetSize(size)}
                                            label={`${size} frames`}
                                        >
                                            <span className="font-mono tabular-nums">{size}</span>
                                        </Chip>
                                    ))}
                                </div>
                                <Button
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => void saveSheet()}
                                    disabled={frameBusy !== null}
                                >
                                    <DownloadSimple weight="bold" className="mr-2 size-4" />
                                    {frameBusy === 'sheet' ? 'Drawing sheet' : `Save sheet of ${sheetSize} frames`}
                                </Button>
                            </div>
                            <p className="text-xs text-gray-600">
                                PNG files, with your crop, rotation and flips applied.
                            </p>
                        </section>
                    </div>
                </div>
            )}
        </div>
    );
}

/** Turns engine errors into a next step for the person; anything unrecognised becomes the fallback. */
function friendly(message: string, fallback = message): string {
    if (/memory|allocation|RangeError/i.test(message)) {
        return 'The browser ran out of memory. Cut a shorter part, pick a smaller size, or close other tabs.';
    }
    if (/decode|codec|unsupported/i.test(message) && !/Try/.test(message)) {
        return 'This browser cannot read this video format. Try Chrome or Edge, or convert it to MP4 first.';
    }
    return fallback;
}

/** Says whether the cut is lossless and where it really starts. */
function CutStatus({ info, edit, onExact }: { info: SourceInfo; edit: Edit; onExact: (exact: boolean) => void }) {
    const plan = planLossless(info, edit);
    const exactId = useId();
    const canBeLossless = plan.start !== null || edit.exact;
    const shift = plan.start !== null ? plan.start - edit.start : 0;
    return (
        <div className="space-y-3 rounded-lg border border-dashed border-gray-300 p-3">
            {plan.start !== null ? (
                <p className="text-sm text-ink">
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
                <p className="text-sm text-ink">
                    <span className="font-medium">Re-encode.</span> <span className="text-gray-600">{plan.reason}</span>
                </p>
            )}
            {canBeLossless && (
                <label
                    htmlFor={exactId}
                    className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm text-gray-600"
                >
                    Exact cut (re-encode) for a frame-accurate start
                    <Switch id={exactId} checked={edit.exact} onCheckedChange={onExact} />
                </label>
            )}
        </div>
    );
}

interface ExportPanelProps {
    info: SourceInfo;
    edit: Edit;
    state: ExportState;
    onUpdate: (change: (e: Edit) => Edit) => void;
    onExport: () => void;
    onCancel: () => void;
    onRetry: () => void;
}

function ExportPanel({ info, edit, state, onUpdate, onExport, onCancel, onRetry }: ExportPanelProps) {
    const size = outputDimensions(info, edit);
    const plan = planLossless(info, edit);
    const duration = outputDuration(edit, plan.start ?? edit.start);
    const cropped = activeCrop(info, edit) ?? editFrame(info, edit);
    const short = Math.min(cropped.width, cropped.height);
    const running = state.status === 'running';
    const changed = hasChanges(info, edit);
    const formatId = useId();
    const sizeId = useId();
    const panelRef = useRef<HTMLElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const downloadRef = useRef<HTMLButtonElement>(null);

    // The Export button unmounts when an export starts and Cancel when it ends: keep focus in the panel
    useEffect(() => {
        const active = document.activeElement;
        const lost = !active || active === document.body || panelRef.current?.contains(active);
        if (!lost) return;
        if (state.status === 'running') cancelRef.current?.focus();
        if (state.status === 'done') downloadRef.current?.focus();
    }, [state.status]);

    return (
        <section ref={panelRef} className="panel space-y-5 p-4 sm:p-6" aria-labelledby="step-export">
            <StepHeading step={4}>
                <span id="step-export">Export</span>
            </StepHeading>
            <fieldset disabled={running} className="space-y-4">
                <legend className="sr-only">Output</legend>
                <div className="space-y-2" role="group" aria-labelledby={formatId}>
                    <p id={formatId} className="text-sm font-medium text-ink">
                        Format
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Chip active={edit.format === 'mp4'} onClick={() => onUpdate((e) => ({ ...e, format: 'mp4' }))}>
                            MP4
                        </Chip>
                        <Chip
                            active={edit.format === 'webm'}
                            onClick={() => onUpdate((e) => ({ ...e, format: 'webm' }))}
                        >
                            WebM
                        </Chip>
                    </div>
                </div>
                <div className="space-y-2" role="group" aria-labelledby={sizeId}>
                    <p id={sizeId} className="text-sm font-medium text-ink">
                        Size
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Chip active={edit.resize === null} onClick={() => onUpdate((e) => ({ ...e, resize: null }))}>
                            Keep
                        </Chip>
                        <Chip
                            active={edit.resize === 1080}
                            disabled={short <= 1080}
                            onClick={() => onUpdate((e) => ({ ...e, resize: 1080 }))}
                        >
                            1080p
                        </Chip>
                        <Chip
                            active={edit.resize === 720}
                            disabled={short <= 720}
                            onClick={() => onUpdate((e) => ({ ...e, resize: 720 }))}
                        >
                            720p
                        </Chip>
                    </div>
                    {short <= 1080 && (
                        <p className="text-xs text-gray-600">
                            {short <= 720
                                ? 'The frame is already 720p or smaller, so it keeps its size.'
                                : 'The frame is already 1080p or smaller, so only 720p shrinks it.'}
                        </p>
                    )}
                </div>
            </fieldset>

            <dl className="text-sm">
                {[
                    ['Output', `${size.width}×${size.height} · ${edit.format.toUpperCase()}`],
                    ['Length', `${formatTime(info.duration)} → ${formatTime(duration)}`],
                ].map(([label, value]) => (
                    <div
                        key={label}
                        className="flex justify-between gap-3 border-b border-dashed border-gray-200 py-2 last:border-0"
                    >
                        <dt className="text-gray-600">{label}</dt>
                        <dd className="font-mono tabular-nums text-ink">{value}</dd>
                    </div>
                ))}
            </dl>

            {state.status === 'running' ? (
                <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                        <span className="text-ink" role="status">
                            Exporting
                        </span>
                        <span className="font-mono tabular-nums text-gray-600" aria-hidden="true">
                            {Math.round(state.progress * 100)}%
                        </span>
                    </div>
                    <Progress
                        value={state.progress * 100}
                        role="progressbar"
                        aria-label="Export progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(state.progress * 100)}
                    />
                    <Button ref={cancelRef} variant="outline" className="w-full" onClick={onCancel}>
                        Cancel
                    </Button>
                </div>
            ) : state.status === 'done' ? null : (
                <Button size="lg" className="w-full font-semibold" onClick={onExport} disabled={!changed}>
                    {plan.start !== null ? 'Export, lossless' : 'Export'}
                </Button>
            )}
            {!changed && state.status === 'idle' && (
                <p className="text-xs text-gray-600">Make a change first: cut, crop, rotate, speed, sound or format.</p>
            )}

            {/* Only browsers without their own video encoder fall back to the engine. */}
            {(typeof VideoEncoder === 'undefined' || (state.status === 'error' && state.needsEngine)) && (
                <DownloadRows ids={['ffmpeg']} />
            )}

            {state.status === 'error' && (
                <div role="alert" className="space-y-2 rounded-lg border border-red-200 p-3 text-sm text-red-700">
                    <p>{state.message}</p>
                    <button
                        type="button"
                        onClick={onRetry}
                        className="min-h-11 font-medium text-primary-800 underline-offset-4 hover:underline"
                    >
                        Try again
                    </button>
                </div>
            )}

            <AnimatePresence initial={false}>
                {state.status === 'done' && (
                    <motion.div
                        key="result"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="space-y-4"
                    >
                        <video
                            src={state.url}
                            controls
                            playsInline
                            className="w-full rounded-md bg-black"
                            aria-label="Exported video"
                        />
                        <dl className="text-sm">
                            {[
                                ['Size', `${formatSize(info.size)} → ${formatSize(state.result.blob.size)}`],
                                ['Length', `${formatTime(info.duration)} → ${formatTime(state.result.duration)}`],
                                [
                                    'Frame',
                                    `${info.width}×${info.height} → ${state.result.width}×${state.result.height}`,
                                ],
                            ].map(([label, value]) => (
                                <div
                                    key={label}
                                    className="flex justify-between gap-3 border-b border-dashed border-gray-200 py-2 last:border-0"
                                >
                                    <dt className="text-gray-600">{label}</dt>
                                    <dd className="font-mono tabular-nums text-ink">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="text-xs text-gray-600">
                            {state.result.lossless
                                ? `Lossless copy, original quality, in ${formatTaken(state.result.timeTaken)}.`
                                : state.result.engine === 'webcodecs'
                                  ? `Re-encoded on this device's video encoder in ${formatTaken(state.result.timeTaken)}.`
                                  : `Re-encoded with ffmpeg.wasm in ${formatTaken(state.result.timeTaken)}.`}
                            {state.result.note && ` ${state.result.note}`}
                        </p>
                        <Button
                            ref={downloadRef}
                            size="lg"
                            className="w-full font-semibold"
                            onClick={() => save(state.result.blob, state.result.fileName)}
                        >
                            <DownloadSimple weight="bold" className="mr-2 size-4" />
                            Download {state.result.fileName}
                        </Button>
                    </motion.div>
                )}
            </AnimatePresence>

            <p className="sr-only" role="status">
                {state.status === 'done' ? `Export finished, ${formatSize(state.result.blob.size)}` : ''}
            </p>

            <p className="text-xs text-gray-600">
                Uses your browser&apos;s video encoder. A browser without one downloads ffmpeg.wasm (about 32 MB) once.
            </p>
        </section>
    );
}
