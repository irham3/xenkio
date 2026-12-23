'use client';

import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import { useDropzone } from '@/lib/file-drop';
import {
    ArrowUUpLeft,
    ArrowUUpRight,
    DownloadSimple,
    Hand,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    Lasso,
    PaintBrush,
    Rectangle,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { CompareView } from '@/components/tools/compare-view';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ObjectEraserScene } from './object-eraser-scene';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { Fold } from '@/components/shared/fold';
import { DownloadRows } from '@/components/tools/download-rows';
import { save } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { BRUSH, ERASE_MODELS, MAX_ZOOM } from '../constants';
import type { EraseModelId, OutputFormat } from '../types';
import { useObjectEraser, type Activity } from '../hooks/use-object-eraser';
import { fitView, MaskEditor, type Tool, type View } from './mask-editor';

const MB = 1024 * 1024;
const megabytes = (bytes: number) => `${Math.round(bytes / MB)} MB`;
const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
const TOOLS: { id: Tool; label: string; key: string; icon: typeof PaintBrush }[] = [
    { id: 'brush', label: 'Brush', key: 'b', icon: PaintBrush },
    { id: 'rectangle', label: 'Rectangle', key: 'r', icon: Rectangle },
    { id: 'lasso', label: 'Lasso', key: 'l', icon: Lasso },
    { id: 'move', label: 'Move the picture', key: 'm', icon: Hand },
];
const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/png', 'PNG'],
    ['image/jpeg', 'JPEG'],
    ['image/webp', 'WebP'],
];

function ToolButton({
    label,
    onClick,
    disabled,
    pressed,
    children,
}: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    pressed?: boolean;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={pressed}
            onClick={onClick}
            disabled={disabled}
            className={cn(
                'grid size-11 shrink-0 cursor-pointer place-items-center rounded-md text-ink transition-colors hover:bg-washi-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40',
                pressed && 'bg-marker text-[#0a1a2a] hover:bg-marker',
            )}
        >
            {children}
        </button>
    );
}

function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const { download, working, area, areas } = activity;
    const percent = download ? (download.loaded / download.total) * 100 : ((area - 1) / areas) * 100;
    return (
        <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-[0.9375rem] text-ink">
                    {download && download.loaded < download.total ? (
                        <>
                            Loading the model{' '}
                            <span className="text-gray-600">
                                {megabytes(download.loaded)} of {megabytes(download.total)}
                            </span>
                        </>
                    ) : working ? (
                        areas > 1 ? (
                            `Erasing area ${area} of ${areas}`
                        ) : (
                            'Erasing'
                        )
                    ) : (
                        'Starting the model'
                    )}
                </p>
                <button type="button" className="btn-secondary" onClick={onCancel}>
                    Cancel
                </button>
            </div>
            <Progress
                value={percent}
                className={cn('h-2', !download && 'motion-safe:animate-pulse')}
                role="progressbar"
                aria-label="Progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(percent)}
            />
        </div>
    );
}

export function ObjectEraser() {
    const eraser = useObjectEraser();
    const { image, activity, pending, model, unsaved } = eraser;
    const busy = Boolean(activity);
    const marked = pending.some((stroke) => !stroke.subtract);
    const brushId = useId();
    const qualityId = useId();
    const [brush, setBrush] = useState(BRUSH.initial);
    const [tool, setTool] = useState<Tool>('brush');
    const [subtract, setSubtract] = useState(false);
    const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 });
    const [shown, setShown] = useState<string>();
    const [compare, setCompare] = useState<{ after: string }>();
    const [format, setFormat] = useState<OutputFormat>('image/png');
    const [quality, setQuality] = useState(0.9);
    const [saving, setSaving] = useState(false);

    useLeaveGuard(busy, eraser.cancel);
    useLeaveGuard(unsaved && !busy, undefined, {
        title: 'Leave without downloading?',
        description: 'The erased picture has not been downloaded yet and will be lost.',
        leave: 'Leave',
        stay: 'Stay',
    });

    // A new picture starts fitted. Set while rendering, so the first paint is already right.
    if (image && shown !== image.originalUrl) {
        setShown(image.originalUrl);
        setView(fitView(image));
        setTool('brush');
        setSubtract(false);
        setCompare(undefined);
    }

    const afterUrl = compare?.after;
    useEffect(
        () => () => {
            if (afterUrl) URL.revokeObjectURL(afterUrl);
        },
        [afterUrl],
    );

    const { load } = eraser;
    const addFiles = useCallback(
        (files: File[]) => {
            const file = files.find(isImage);
            if (!file) {
                toast.error('Choose an image: PNG, JPEG, WebP, AVIF, GIF or BMP.');
                return;
            }
            if (unsaved && !window.confirm('Replace the picture? The erased one has not been downloaded.')) return;
            void load(file);
        },
        [load, unsaved],
    );
    const dragging = useWindowDrop(addFiles, true);
    const dropzone = useDropzone({
        // Rejected files are passed on too, so a wrong file gets the same message as a dropped one.
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        accept: { 'image/*': [] },
    });

    const changeBrush = (step: number) => setBrush((b) => Math.min(BRUSH.max, Math.max(BRUSH.min, b + step)));
    const zoomBy = (factor: number) => {
        if (!image) return;
        const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom * factor));
        setView(zoom === 1 ? fitView(image) : { ...view, zoom });
    };
    const toggleCompare = () => {
        if (compare || !image) {
            setCompare(undefined);
            return;
        }
        image.canvas.toBlob((blob) => {
            if (blob) setCompare({ after: URL.createObjectURL(blob) });
            else toast.error('This picture is too large to compare in this browser.');
        });
    };
    const download = async () => {
        setSaving(true);
        try {
            const file = await eraser.exportImage(format, quality);
            save(file.blob, file.name);
            eraser.markSaved();
        } catch (problem) {
            toast.error(problem instanceof Error ? problem.message : 'The file could not be saved.');
        } finally {
            setSaving(false);
        }
    };
    // On the window, not the tool: pressing Erase takes its button away and the focus with it.
    useEffect(() => {
        const onShortcut = (event: KeyboardEvent) => {
            if (!image || busy || compare) return;
            // Single letters and undo belong to a field that is being typed in.
            const field = event.target instanceof HTMLElement && event.target.closest('input, textarea, select');
            if (field && !(field instanceof HTMLInputElement && field.type === 'radio')) return;
            const key = event.key.toLowerCase();
            if (!(event.metaKey || event.ctrlKey)) {
                if (event.altKey) return;
                const picked = TOOLS.find((t) => t.key === key);
                if (picked) setTool(picked.id);
                else if (key === 'x') setSubtract((s) => !s);
                else return;
            } else if (key === 'z' && !event.shiftKey) eraser.undo();
            else if (key === 'y' || key === 'z') eraser.redo();
            else return;
            event.preventDefault();
        };
        window.addEventListener('keydown', onShortcut);
        return () => window.removeEventListener('keydown', onShortcut);
    });

    const zone = { ...dropzone, isDragActive: dragging };
    const dropTarget = image ? (
        <AddFiles dropzone={zone} label="Choose another image" />
    ) : (
        <StartSheet
            dropzone={zone}
            title="Drop an image here"
            hint="PNG, JPEG, WebP or AVIF. Use pictures you have the right to edit; they stay on this device"
            action="Choose an image"
            scene={<ObjectEraserScene />}
            onFiles={addFiles}
            sample={{ label: 'Try a sample photo', files: ['walker'] }}
        />
    );

    return (
        <div className="w-full space-y-6">
            <section className="space-y-4" aria-label="Image">
                {!image && dropTarget}
                {eraser.error && !image && (
                    <p role="alert" className="text-[0.9375rem] text-error-600">
                        {eraser.error}
                    </p>
                )}
            </section>

            {image && (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="tool-stage min-w-0 space-y-3" aria-label="Picture">
                        <div className="flex flex-wrap items-center gap-2">
                            {TOOLS.map(({ id, label, key, icon: Icon }) => (
                                <ToolButton
                                    key={id}
                                    label={`${label} (${key.toUpperCase()})`}
                                    pressed={tool === id}
                                    disabled={Boolean(compare)}
                                    onClick={() => setTool(id)}
                                >
                                    <Icon weight="bold" className="size-5" />
                                </ToolButton>
                            ))}
                            {/* Grouped so a narrow screen moves them down together. */}
                            <div className="flex gap-2">
                                <ToolButton label="Zoom out" disabled={view.zoom <= 1} onClick={() => zoomBy(1 / 1.5)}>
                                    <MagnifyingGlassMinus weight="bold" className="size-5" />
                                </ToolButton>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    aria-label="Fit the picture"
                                    onClick={() => setView(fitView(image))}
                                >
                                    {view.zoom === 1 ? 'Fit' : `${view.zoom.toFixed(1)}×`}
                                </button>
                                <ToolButton
                                    label="Zoom in"
                                    disabled={view.zoom >= MAX_ZOOM}
                                    onClick={() => zoomBy(1.5)}
                                >
                                    <MagnifyingGlassPlus weight="bold" className="size-5" />
                                </ToolButton>
                            </div>
                            {/* Off while comparing, as the keys are: undoing the only erase would also take away the way back. */}
                            <div className="ml-auto flex gap-2">
                                <ToolButton
                                    label="Undo"
                                    disabled={!eraser.canUndo || busy || Boolean(compare)}
                                    onClick={eraser.undo}
                                >
                                    <ArrowUUpLeft weight="bold" className="size-5" />
                                </ToolButton>
                                <ToolButton
                                    label="Redo"
                                    disabled={!eraser.canRedo || busy || Boolean(compare)}
                                    onClick={eraser.redo}
                                >
                                    <ArrowUUpRight weight="bold" className="size-5" />
                                </ToolButton>
                            </div>
                        </div>
                        {/* The editor stays mounted while comparing, so zoom and paint are as they were. */}
                        <div className={cn(compare && 'hidden')}>
                            <MaskEditor
                                image={image}
                                strokes={pending}
                                brush={brush}
                                tool={tool}
                                subtract={subtract}
                                view={view}
                                onView={setView}
                                onStroke={eraser.addStroke}
                                onBrush={changeBrush}
                                disabled={busy}
                            />
                        </div>
                        {compare && (
                            <CompareView
                                before={image.originalUrl}
                                after={compare.after}
                                width={image.width}
                                height={image.height}
                                zoom="fit"
                                beforeAlt="Before: the original picture"
                                afterAlt="After: with the marked parts erased"
                            />
                        )}
                        {dropTarget}
                    </section>
                    <div className="tool-side min-w-0 space-y-5">
                        <h2 className="text-xl font-semibold text-ink">Mark it, then erase</h2>
                        <fieldset disabled={Boolean(compare)}>
                            <Choices
                                legend="What a new mark does"
                                name="erase-mode"
                                value={subtract ? 'subtract' : 'add'}
                                options={[
                                    { value: 'add', label: 'Add' },
                                    { value: 'subtract', label: 'Subtract' },
                                ]}
                                onChange={(value) => setSubtract(value === 'subtract')}
                            />
                        </fieldset>

                        {tool === 'brush' && (
                            <div className="space-y-1">
                                <div className="flex items-baseline justify-between">
                                    <span id={brushId} className="font-medium text-ink">
                                        Brush size
                                    </span>
                                    <span className="text-gray-600">{brush} px</span>
                                </div>
                                <Slider
                                    aria-labelledby={brushId}
                                    className="py-4"
                                    min={BRUSH.min}
                                    max={BRUSH.max}
                                    value={[brush]}
                                    onValueChange={([value]) => setBrush(value)}
                                />
                            </div>
                        )}
                        {activity && <ActivityLine activity={activity} onCancel={eraser.cancel} />}
                        {eraser.error && (
                            <p role="alert" className="text-[0.9375rem] text-error-600">
                                {eraser.error}
                            </p>
                        )}
                        <div className="tool-action flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                className={marked || !eraser.hasErased ? 'btn-primary' : 'btn-secondary'}
                                disabled={!marked || busy || Boolean(compare) || !eraser.modelReady}
                                onClick={() => void eraser.erase()}
                            >
                                Erase
                            </button>
                            {pending.length > 0 && (
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    disabled={busy}
                                    onClick={eraser.clearPaint}
                                >
                                    Clear selection
                                </button>
                            )}
                            {eraser.hasErased && (
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    aria-pressed={Boolean(compare)}
                                    disabled={busy}
                                    onClick={toggleCompare}
                                >
                                    {compare ? 'Back to editing' : 'Compare with original'}
                                </button>
                            )}
                        </div>
                        <p className="text-[0.9375rem] text-gray-600">
                            {marked
                                ? 'Cover the whole object, including its shadow.'
                                : eraser.hasErased
                                  ? 'Paint again to touch up what is left.'
                                  : 'Paint, box or lasso what you want gone.'}{' '}
                            {!eraser.modelReady && `Download the ${ERASE_MODELS[model].label} model to start.`}
                        </p>
                        {eraser.canRetryWithBest && !compare && (
                            <button type="button" className="link-action" onClick={eraser.retryWithBest}>
                                Not clean enough? Redo it with Best
                            </button>
                        )}
                        <Fold label={`Model: ${ERASE_MODELS[model].label}`}>
                            <fieldset className="grid gap-2 pb-3 disabled:opacity-60" disabled={busy}>
                                <legend className="sr-only">Model</legend>
                                {(Object.keys(ERASE_MODELS) as EraseModelId[]).map((id) => {
                                    const option = ERASE_MODELS[id];
                                    return (
                                        <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                                            <input
                                                type="radio"
                                                name="erase-model"
                                                checked={model === id}
                                                onChange={() => eraser.setModel(id)}
                                                className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                                            />
                                            <span className="min-w-0">
                                                <span className="block font-medium text-ink">{option.label}</span>
                                                <span className="block text-[0.9375rem] text-gray-600">
                                                    {option.hint}
                                                </span>
                                            </span>
                                        </label>
                                    );
                                })}
                            </fieldset>
                        </Fold>
                        <DownloadRows
                            ids={[`erase-${model}`]}
                            compact
                            className="border-t border-dashed border-gray-300 pt-4"
                        />
                        {eraser.hasErased && (
                            <div className="space-y-5 border-t border-dashed border-gray-300 pt-5">
                                <h2 className="text-xl font-semibold text-ink">Download</h2>
                                <Choices
                                    showLegend
                                    legend="Format"
                                    name="erase-format"
                                    options={FORMAT_OPTIONS.map(([value, label]) => ({ value, label }))}
                                    value={format}
                                    onChange={setFormat}
                                />
                                {format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                                {format !== 'image/png' && (
                                    <div className="space-y-2">
                                        <div className="flex items-baseline justify-between">
                                            <span id={qualityId} className="font-medium text-ink">
                                                Quality
                                            </span>
                                            <span className="text-gray-600">{Math.round(quality * 100)}</span>
                                        </div>
                                        <Slider
                                            aria-labelledby={qualityId}
                                            className="py-3"
                                            min={0.4}
                                            max={1}
                                            step={0.05}
                                            value={[quality]}
                                            onValueChange={([value]) => setQuality(value)}
                                        />
                                    </div>
                                )}
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                    <button
                                        type="button"
                                        className={marked ? 'btn-secondary' : 'btn-primary'}
                                        disabled={busy || saving}
                                        onClick={() => void download()}
                                    >
                                        <DownloadSimple weight="bold" aria-hidden />
                                        {saving ? 'Saving' : 'Download'}
                                    </button>
                                    <span className="text-gray-600">
                                        {image.width} × {image.height} px
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
