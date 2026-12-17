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
    UploadSimple,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choice, DriveLinkImport } from '@/components/shared';
import { CompareView } from '@/components/tools/compare-view';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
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
                'grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg border border-gray-200 text-ink transition-colors hover:border-primary-600/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40',
                pressed ? 'border-solid bg-solid text-white' : 'bg-surface',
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
        <div className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-sm text-ink">
                    {download && download.loaded < download.total ? (
                        <>
                            Loading the model{' '}
                            <span className="font-mono text-xs text-gray-600">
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
                <Button size="sm" variant="outline" className="h-11" onClick={onCancel}>
                    Cancel
                </Button>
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
    const { getRootProps, getInputProps } = useDropzone({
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

    const dropTarget = (
        <div
            {...getRootProps({ 'aria-label': 'Choose an image' })}
            className={cn(
                'dropzone flex cursor-pointer flex-col items-center justify-center gap-2 text-center',
                image ? 'p-4' : 'px-6 py-14 sm:py-20',
                dragging && 'border-primary bg-primary-50',
            )}
        >
            <input {...getInputProps()} />
            {!image && <UploadSimple className="size-8 text-brand" weight="bold" aria-hidden />}
            <p className="text-base font-medium text-ink">
                {dragging
                    ? 'Drop to open the image'
                    : image
                      ? 'Choose another image'
                      : 'Drop an image anywhere on this page, or click to choose'}
            </p>
            {!image && (
                <p className="text-sm text-gray-600">
                    PNG, JPEG, WebP or AVIF. Use pictures you have the right to edit; they stay on this device
                </p>
            )}
        </div>
    );

    return (
        <div className="w-full space-y-6">
            <section className="space-y-4" aria-label="Image">
                {image && <StepHeading step={1}>Image</StepHeading>}
                {dropTarget}
                <DriveLinkImport onFile={(file) => addFiles([file])} />
                {eraser.error && !image && (
                    <p role="alert" className="text-sm text-red-700">
                        {eraser.error}
                    </p>
                )}
            </section>

            {image && (
                <>
                    <section className="panel min-w-0 space-y-4 p-4 sm:p-6">
                        <StepHeading step={2}>Mark it, then erase</StepHeading>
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
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-11 min-w-20 font-mono text-xs"
                                    aria-label="Fit the picture"
                                    onClick={() => setView(fitView(image))}
                                >
                                    {view.zoom === 1 ? 'Fit' : `${view.zoom.toFixed(1)}×`}
                                </Button>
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
                        <fieldset className="flex flex-wrap gap-2" disabled={Boolean(compare)}>
                            <legend className="sr-only">What a new mark does</legend>
                            {([false, true] as const).map((value) => (
                                <label
                                    key={String(value)}
                                    className="flex min-h-11 cursor-pointer items-center rounded-full bg-washi-deep px-5 text-sm font-medium text-ink has-checked:bg-solid has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                >
                                    <input
                                        type="radio"
                                        name="erase-mode"
                                        className="sr-only"
                                        checked={subtract === value}
                                        onChange={() => setSubtract(value)}
                                    />
                                    {value ? 'Subtract' : 'Add'}
                                </label>
                            ))}
                        </fieldset>
                        {tool === 'brush' && (
                            <div className="space-y-1">
                                <div className="flex items-baseline justify-between">
                                    <span id={brushId} className="text-sm font-medium text-ink">
                                        Brush size
                                    </span>
                                    <span className="font-mono text-xs text-gray-600">{brush} px</span>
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

                        {activity && <ActivityLine activity={activity} onCancel={eraser.cancel} />}
                        {eraser.error && (
                            <p role="alert" className="text-sm text-red-700">
                                {eraser.error}
                            </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3">
                            <Button
                                className="h-12 px-8"
                                variant={marked || !eraser.hasErased ? 'default' : 'outline'}
                                disabled={!marked || busy || Boolean(compare) || !eraser.modelReady}
                                onClick={() => void eraser.erase()}
                            >
                                Erase
                            </Button>
                            {pending.length > 0 && (
                                <Button variant="outline" className="h-11" disabled={busy} onClick={eraser.clearPaint}>
                                    Clear selection
                                </Button>
                            )}
                            {eraser.hasErased && (
                                <Button
                                    variant="outline"
                                    className="h-11"
                                    aria-pressed={Boolean(compare)}
                                    disabled={busy}
                                    onClick={toggleCompare}
                                >
                                    {compare ? 'Back to editing' : 'Compare with original'}
                                </Button>
                            )}
                        </div>
                        <p className="text-sm text-gray-600">
                            {marked
                                ? 'Cover the whole object, including its shadow.'
                                : eraser.hasErased
                                  ? 'Paint again to touch up what is left.'
                                  : 'Paint, box or lasso what you want gone.'}{' '}
                            {!eraser.modelReady && `Download the ${ERASE_MODELS[model].label} model below first.`}
                        </p>
                        <details className="border-t border-dashed border-gray-200 pt-2">
                            <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-ink">
                                Model: {ERASE_MODELS[model].label}
                            </summary>
                            <fieldset className="grid gap-2 pt-2 disabled:opacity-60 sm:grid-cols-2" disabled={busy}>
                                <legend className="sr-only">Model</legend>
                                {(Object.keys(ERASE_MODELS) as EraseModelId[]).map((id) => {
                                    const option = ERASE_MODELS[id];
                                    return (
                                        <label
                                            key={id}
                                            className="block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                        >
                                            <input
                                                type="radio"
                                                name="erase-model"
                                                className="sr-only"
                                                checked={model === id}
                                                onChange={() => eraser.setModel(id)}
                                            />
                                            <span className="block text-sm font-medium text-ink">{option.label}</span>
                                            <span className="mt-0.5 block text-xs text-gray-600">{option.hint}</span>
                                        </label>
                                    );
                                })}
                            </fieldset>
                        </details>
                        <DownloadRows
                            ids={Object.keys(ERASE_MODELS).map((id) => `erase-${id}`)}
                            compact
                            className="border-t border-dashed border-gray-200 pt-4"
                        />
                    </section>

                    {eraser.hasErased && (
                        <section className="panel space-y-5 p-4 sm:p-6">
                            <StepHeading step={3}>Download</StepHeading>
                            <Choice
                                legend="Format"
                                name="erase-format"
                                options={FORMAT_OPTIONS}
                                value={format}
                                onChange={setFormat}
                            />
                            {format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                            {format !== 'image/png' && (
                                <div className="space-y-2">
                                    <div className="flex items-baseline justify-between">
                                        <span id={qualityId} className="text-sm font-medium text-ink">
                                            Quality
                                        </span>
                                        <span className="font-mono text-xs text-gray-600">
                                            {Math.round(quality * 100)}
                                        </span>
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
                                <Button
                                    className="h-12 px-8"
                                    variant={marked ? 'outline' : 'default'}
                                    disabled={busy || saving}
                                    onClick={() => void download()}
                                >
                                    <DownloadSimple weight="bold" aria-hidden />
                                    {saving ? 'Saving' : 'Download'}
                                </Button>
                                <span className="font-mono text-xs text-gray-600">
                                    {image.width} × {image.height} px
                                </span>
                            </div>
                        </section>
                    )}
                </>
            )}
        </div>
    );
}
