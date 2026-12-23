'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowCounterClockwise, ArrowsOutCardinal, Trash } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { ImageSave } from '@/components/tools/image-save';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { CUT_MODELS, CUT_MODEL_IDS, type CutModelId } from '@/features/click-to-cut/lib/models';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { ERASE_MODELS } from '@/features/object-eraser/constants';
import type { EraseModelId } from '@/features/object-eraser/types';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { context2d } from '@/lib/canvas-image';
import { useDropzone } from '@/lib/file-drop';
import { handOff } from '@/lib/file-handoff';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { START, useMoveObject, type Activity } from '../hooks/use-move-object';
import { MoveObjectScene } from './move-object-scene';

type Mode = 'add' | 'remove' | 'move';
const FILL_IDS: EraseModelId[] = ['best', 'quick'];
const ARROWS: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};
const MB = 1024 * 1024;
const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);

function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const { download, done } = activity;
    const loading = download && download.loaded < download.total;
    const percent = loading ? (download.loaded / download.total) * 100 : done * 100;
    return (
        <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-[0.9375rem] text-ink">
                    {loading
                        ? `Loading the model, ${Math.round(download.loaded / MB)} of ${Math.round(download.total / MB)} MB`
                        : done === 0
                          ? 'Starting the model'
                          : `Filling where the object was, ${Math.round(done * 100)}%`}
                </p>
                <button type="button" className="btn-secondary" onClick={onCancel}>
                    Cancel
                </button>
            </div>
            <Progress value={percent} className="h-2" aria-label="Progress" />
        </div>
    );
}

export function MoveObject() {
    const tool = useMoveObject();
    const router = useRouter();
    const { photo, object, hole, placement, result, activity, points } = tool;
    const [mode, setMode] = useState<Mode>('add');
    const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
    const view = useRef<HTMLCanvasElement>(null);
    const drag = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);
    const busy = Boolean(activity);

    useLeaveGuard(busy, tool.cancel);
    useLeaveGuard(tool.unsaved && !busy, undefined, {
        title: 'Leave without downloading?',
        description: 'The edited photo has not been downloaded. It is not kept anywhere.',
        leave: 'Leave',
        stay: 'Stay',
    });

    const addFiles = useCallback(
        (files: File[]) => {
            const file = files.find(isImage);
            if (!file) {
                toast.error('Choose a photo: PNG, JPEG, WebP or AVIF.');
                return;
            }
            if (tool.unsaved && !window.confirm('Open another photo? The edited one has not been downloaded.')) return;
            setMode('add');
            setCursor(null);
            void tool.load(file);
        },
        [tool],
    );
    const dragging = useWindowDrop(addFiles, true);
    const dropzone = useDropzone({
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        accept: { 'image/*': [] },
    });

    // The photo, the selection or the object in its new place, and the marks
    useEffect(() => {
        const canvas = view.current;
        if (!canvas || !photo) return;
        const { width, height } = photo.view;
        canvas.width = width;
        canvas.height = height;
        const context = context2d(canvas);
        context.drawImage(photo.view, 0, 0);
        const unit = Math.max(width, height) / 100;
        if (object && hole && mode === 'move') {
            if (!placement.keep) {
                context.save();
                context.globalAlpha = 0.7;
                const tint = document.createElement('canvas');
                tint.width = width;
                tint.height = height;
                const layer = context2d(tint);
                layer.fillStyle = '#e8e6e1';
                layer.fillRect(0, 0, width, height);
                layer.globalCompositeOperation = 'destination-in';
                layer.drawImage(hole, 0, 0);
                context.drawImage(tint, 0, 0);
                context.restore();
            }
            const { x, y, right, bottom } = object.bounds;
            const w = (right - x) * placement.size;
            const h = (bottom - y) * placement.size;
            const cx = (x + right) / 2 + placement.dx * photo.scale;
            const cy = (y + bottom) / 2 + placement.dy * photo.scale;
            context.drawImage(object.cut, x, y, right - x, bottom - y, cx - w / 2, cy - h / 2, w, h);
            context.setLineDash([unit, unit]);
            context.lineWidth = unit * 0.25;
            context.strokeStyle = '#ffffff';
            context.strokeRect(cx - w / 2, cy - h / 2, w, h);
            return;
        }
        if (object) {
            context.save();
            context.globalAlpha = 0.5;
            const tint = document.createElement('canvas');
            tint.width = width;
            tint.height = height;
            const layer = context2d(tint);
            layer.fillStyle = '#2563eb';
            layer.fillRect(0, 0, width, height);
            layer.globalCompositeOperation = 'destination-in';
            layer.drawImage(object.alpha, 0, 0);
            context.drawImage(tint, 0, 0);
            context.restore();
        }
        context.lineWidth = unit * 0.4;
        context.strokeStyle = '#ffffff';
        for (const point of points) {
            context.beginPath();
            context.arc(point.x, point.y, unit, 0, Math.PI * 2);
            context.fillStyle = point.keep ? '#16a34a' : '#dc2626';
            context.fill();
            context.stroke();
        }
        if (cursor && mode !== 'move') context.strokeRect(cursor.x - unit, cursor.y - unit, unit * 2, unit * 2);
    }, [photo, object, hole, placement, points, mode, cursor]);

    const at = (event: React.PointerEvent<HTMLCanvasElement>) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const { width, height } = event.currentTarget;
        return {
            x: Math.min(Math.max(((event.clientX - bounds.left) / bounds.width) * width, 0), width - 1),
            y: Math.min(Math.max(((event.clientY - bounds.top) / bounds.height) * height, 0), height - 1),
        };
    };

    const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
        if (busy) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { ...at(event), dx: placement.dx, dy: placement.dy };
    };

    const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
        const from = drag.current;
        if (!from || mode !== 'move' || !photo) return;
        const to = at(event);
        tool.setPlacement({
            ...placement,
            dx: Math.round(from.dx + (to.x - from.x) / photo.scale),
            dy: Math.round(from.dy + (to.y - from.y) / photo.scale),
        });
    };

    const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
        const from = drag.current;
        drag.current = null;
        if (!from || mode === 'move' || !tool.encoded) return;
        tool.select([...points, { ...at(event), keep: mode === 'add' && !event.altKey }]);
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLCanvasElement>) => {
        if (!photo || busy) return;
        const arrow = ARROWS[event.key];
        const { width, height } = photo.view;
        if (arrow && mode === 'move') {
            event.preventDefault();
            const step = (Math.max(width, height) * (event.shiftKey ? 0.05 : 0.01)) / photo.scale;
            tool.setPlacement({
                ...placement,
                dx: Math.round(placement.dx + arrow[0] * step),
                dy: Math.round(placement.dy + arrow[1] * step),
            });
        } else if (arrow) {
            event.preventDefault();
            const from = cursor ?? { x: width / 2, y: height / 2 };
            const step = Math.max(width, height) * (event.shiftKey ? 0.1 : 0.02);
            setCursor({
                x: Math.min(Math.max(from.x + arrow[0] * step, 0), width - 1),
                y: Math.min(Math.max(from.y + arrow[1] * step, 0), height - 1),
            });
        } else if (event.key === 'Enter' && mode !== 'move' && tool.encoded) {
            event.preventDefault();
            tool.select([...points, { ...(cursor ?? { x: width / 2, y: height / 2 }), keep: mode === 'add' }]);
        }
    };

    const moved = placement.dx !== 0 || placement.dy !== 0 || placement.size !== 1;
    const canApply = Boolean(object) && (moved || placement.keep) && (placement.keep || tool.fillReady) && !busy;

    const cleanUp = async () => {
        if (!result || !photo) return;
        const file = await tool.exportImage('image/png', 1);
        handOff(new File([file.blob], file.name, { type: 'image/png' }), '/tools/object-eraser');
        router.push('/tools/object-eraser');
    };

    const modes: [Mode, string][] = [
        ['add', 'Select'],
        ['remove', 'Leave out'],
        ['move', 'Move'],
    ];

    return (
        <div className="w-full space-y-6">
            {!photo && (
                <section className="space-y-4" aria-label="Photo">
                    <StartSheet
                        dropzone={{ ...dropzone, isDragActive: dragging }}
                        title="Drop a photo here"
                        hint="PNG, JPEG, WebP or AVIF. Use photos you have the right to edit; they stay on this device"
                        action="Choose a photo"
                        scene={<MoveObjectScene />}
                        onFiles={addFiles}
                        sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                    />
                    {tool.error && !photo && (
                        <p role="alert" className="text-[0.9375rem] text-error-600">
                            {tool.error}
                        </p>
                    )}
                </section>
            )}

            {photo && !result && (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="tool-stage min-w-0 space-y-3" aria-label="Photo">
                        <div className="flex flex-wrap items-center gap-3">
                            <div role="radiogroup" aria-label="What the pointer does" className="inline-flex gap-1">
                                {modes.map(([value, label]) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={mode === value}
                                        disabled={busy || (value === 'move' && !object)}
                                        className={cn(
                                            'inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-medium',
                                            mode === value
                                                ? 'bg-marker text-[#0a1a2a]'
                                                : 'text-ink hover:bg-washi-deep disabled:opacity-40',
                                        )}
                                        onClick={() => setMode(value)}
                                    >
                                        {value === 'move' && (
                                            <ArrowsOutCardinal className="size-4" weight="bold" aria-hidden />
                                        )}
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                className="link-action disabled:opacity-40"
                                disabled={busy || !points.length}
                                onClick={() => {
                                    setMode('add');
                                    tool.select(points.slice(0, -1));
                                }}
                            >
                                <ArrowCounterClockwise className="size-4" weight="bold" aria-hidden />
                                Undo
                            </button>
                            <button
                                type="button"
                                className="link-action disabled:opacity-40"
                                disabled={busy || !points.length}
                                onClick={() => {
                                    setMode('add');
                                    tool.select([]);
                                }}
                            >
                                <Trash className="size-4" weight="bold" aria-hidden />
                                Clear selection
                            </button>
                        </div>
                        <p className="text-[0.9375rem] text-gray-600" role="status" aria-live="polite">
                            {!tool.cutReady
                                ? 'Download the selection model above to start.'
                                : tool.thinking
                                  ? `${tool.thinking}…`
                                  : mode === 'move'
                                    ? 'Drag the object, or use the arrow keys, to place it.'
                                    : object
                                      ? 'Click more of the object to add it, or use Leave out for parts that should stay. Then choose Move.'
                                      : 'Click the object you want to move.'}
                        </p>
                        <div className="grid place-items-center">
                            <canvas
                                ref={view}
                                tabIndex={0}
                                role="application"
                                aria-label="Photo. Arrow keys move a marker or the object; Enter selects at the marker."
                                className={cn(
                                    'h-auto max-h-[70vh] max-w-full touch-none rounded-md',
                                    mode === 'move' ? 'cursor-move' : tool.encoded && 'cursor-crosshair',
                                )}
                                onPointerDown={onPointerDown}
                                onPointerMove={onPointerMove}
                                onPointerUp={onPointerUp}
                                onKeyDown={onKeyDown}
                            />
                        </div>
                        <AddFiles dropzone={{ ...dropzone, isDragActive: dragging }} label="Choose another photo" />
                    </section>
                    <div className="tool-side min-w-0 space-y-5">
                        <h2 className="text-xl font-semibold text-ink">Select the object, then move it</h2>
                        <ModelPicker
                            legend="Selection model"
                            hint="Segment Anything finds the object you click. Downloaded once."
                            name="move-cut-model"
                            value={tool.cutModel}
                            disabled={busy}
                            onChange={(id) => tool.chooseCutModel(id as CutModelId)}
                            options={CUT_MODEL_IDS.map((id) => ({ ...CUT_MODELS[id], id, supported: true }))}
                        />
                        <DownloadRows ids={[CUT_MODELS[tool.cutModel].downloadId]} compact />
                        {object && (
                            <div className="space-y-5 border-t border-dashed border-gray-300 pt-5">
                                <div className="space-y-2">
                                    <div className="flex items-baseline justify-between">
                                        <span id="move-size" className="text-[0.9375rem] font-medium text-ink">
                                            Size
                                        </span>
                                        <span className="text-gray-600 tabular-nums">
                                            {Math.round(placement.size * 100)}%
                                        </span>
                                    </div>
                                    <Slider
                                        aria-labelledby="move-size"
                                        className="py-3"
                                        min={0.5}
                                        max={2}
                                        step={0.05}
                                        disabled={busy}
                                        value={[placement.size]}
                                        onValueChange={([size]) => {
                                            setMode('move');
                                            tool.setPlacement({ ...placement, size });
                                        }}
                                    />
                                </div>
                                <label className="flex min-h-11 items-center gap-3 text-[0.9375rem] text-ink">
                                    <input
                                        type="checkbox"
                                        checked={placement.keep}
                                        disabled={busy}
                                        onChange={(event) =>
                                            tool.setPlacement({ ...placement, keep: event.target.checked })
                                        }
                                    />
                                    Keep the original too, and add a copy
                                </label>
                                {!placement.keep && (
                                    <>
                                        <ModelPicker
                                            legend="Filling where it was"
                                            hint="The same models as the Object Eraser, so one download serves both."
                                            name="move-fill-model"
                                            value={tool.fillModel}
                                            disabled={busy}
                                            onChange={(id) => tool.setFillModel(id as EraseModelId)}
                                            options={FILL_IDS.map((id) => ({
                                                id,
                                                label: ERASE_MODELS[id].label,
                                                detail: ERASE_MODELS[id].hint,
                                                downloadId: `erase-${id}`,
                                                supported: true,
                                            }))}
                                        />
                                        <DownloadRows ids={[`erase-${tool.fillModel}`]} compact />
                                    </>
                                )}
                                {activity && <ActivityLine activity={activity} onCancel={tool.cancel} />}
                                {tool.error && (
                                    <p role="alert" className="text-[0.9375rem] text-error-600">
                                        {tool.error}
                                    </p>
                                )}
                                <div className="flex flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        disabled={!canApply}
                                        onClick={() => void tool.apply()}
                                    >
                                        <ArrowsOutCardinal weight="bold" aria-hidden />
                                        {placement.keep ? 'Add the copy' : 'Move'}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        disabled={busy || !moved}
                                        onClick={() => tool.setPlacement({ ...START, keep: placement.keep })}
                                    >
                                        Put it back
                                    </button>
                                    {!moved && !placement.keep && (
                                        <p className="text-[0.9375rem] text-gray-600">
                                            Drag the object somewhere new first.
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {photo && result && (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="tool-stage min-w-0 space-y-4" aria-label="Photo">
                        <CompareView
                            before={result.beforeUrl}
                            after={result.afterUrl}
                            width={result.canvas.width}
                            height={result.canvas.height}
                            zoom="fit"
                            beforeAlt="Before: the photo as it was"
                            afterAlt="After: the object in its new place"
                        />
                        <AddFiles dropzone={{ ...dropzone, isDragActive: dragging }} label="Choose another photo" />
                    </section>
                    <div className="tool-side min-w-0 space-y-5">
                        <h2 className="text-xl font-semibold text-ink">Check and download</h2>
                        <p className="text-[0.9375rem] text-gray-600">
                            Where the object was is made up by the model, and its shadow or reflection stays behind.
                            Check the edges, and say the photo was edited where that matters.
                        </p>
                        <ImageSave name="move" exportImage={tool.exportImage} onSaved={tool.markSaved}>
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => {
                                    setMode('add');
                                    tool.continueFromResult();
                                }}
                            >
                                Move another object
                            </button>
                            <button type="button" className="btn-secondary" onClick={() => void cleanUp()}>
                                Clean up leftovers in Object Eraser
                            </button>
                            <button type="button" className="btn-secondary" onClick={tool.clearResult}>
                                Back to editing
                            </button>
                        </ImageSave>
                    </div>
                </div>
            )}
        </div>
    );
}
