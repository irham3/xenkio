'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { cn } from '@/lib/utils';
import { ExtendPhotoScene } from './extend-photo-scene';
import { useCallback, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowsOutSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { CHECKERBOARD, CompareView } from '@/components/tools/compare-view';
import { ImageSave } from '@/components/tools/image-save';
import { DownloadRows } from '@/components/tools/download-rows';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { DETAILS, DIFFUSION, EXTEND_MODELS, FRAMES, MAX_SIDE_SHARE } from '../constants';
import type { Anchor, Detail, ExtendModel, FrameId, Sides } from '../types';
import { useExtendPhoto, type Activity, type Source } from '../hooks/use-extend-photo';
import { drawnSides, growsSideways, hasBackdrop, NO_SIDES, outputSize, sidesForRatio } from '../lib/plan';

const MB = 1024 * 1024;
const megabytes = (bytes: number) => `${Math.round(bytes / MB)} MB`;
const isImage = (file: File) => file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
type Place = 'start' | 'center' | 'end';
const ANCHORS: Record<Place, Anchor> = { start: 0, center: 0.5, end: 1 };
const SIDE_LABELS: [keyof Sides, string][] = [
    ['left', 'Left'],
    ['right', 'Right'],
    ['top', 'Top'],
    ['bottom', 'Bottom'],
];
/** The new frame with the picture placed in it; the empty part shows as a checkerboard. */
function FramePreview({ source, sides }: { source: Source; sides: Sides }) {
    const { width, height } = outputSize(source.width, source.height, sides);
    const percent = (value: number, of: number) => `${(value / of) * 100}%`;
    return (
        <div className="grid place-items-center rounded-lg bg-washi-deep/40 p-4">
            <motion.div
                layout
                transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
                className="relative max-h-[60vh] w-full overflow-hidden rounded-md"
                style={{
                    ...CHECKERBOARD,
                    aspectRatio: `${width} / ${height}`,
                    maxWidth: `calc(60vh * ${width / height})`,
                }}
                role="img"
                aria-label={`Preview: the picture in a ${width} by ${height} pixel frame. The checkered area will be filled in.`}
            >
                <motion.div
                    layout
                    transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
                    className="absolute bg-[length:100%_100%] outline outline-1 outline-white/70"
                    style={{
                        backgroundImage: `url(${source.url})`,
                        left: percent(sides.left, width),
                        top: percent(sides.top, height),
                        width: percent(source.width, width),
                        height: percent(source.height, height),
                    }}
                />
            </motion.div>
        </div>
    );
}

function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const { download, done } = activity;
    const loading = download && download.loaded < download.total;
    const percent = loading ? (download.loaded / download.total) * 100 : done * 100;
    return (
        <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-[0.9375rem] text-ink">
                    {loading ? (
                        <>
                            Loading the model{' '}
                            <span className="text-gray-600">
                                {megabytes(download.loaded)} of {megabytes(download.total)}
                            </span>
                        </>
                    ) : done === 0 ? (
                        'Starting the model'
                    ) : (
                        <>
                            Drawing the new area <span className="text-gray-600">{Math.round(done * 100)}%</span>
                        </>
                    )}
                </p>
                <button type="button" className="btn-secondary" onClick={onCancel}>
                    Cancel
                </button>
            </div>
            <Progress
                value={percent}
                className="h-2"
                role="progressbar"
                aria-label="Progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(percent)}
            />
        </div>
    );
}

export function ExtendPhoto() {
    const tool = useExtendPhoto();
    const { source, activity, result, detail, unsaved } = tool;
    const busy = Boolean(activity);
    const [frame, setFrame] = useState<FrameId>('16:9');
    const [place, setPlace] = useState<Place>('center');
    const [custom, setCustom] = useState<Sides>({ left: 0.25, right: 0.25, top: 0, bottom: 0 });

    useLeaveGuard(busy, tool.cancel);
    useLeaveGuard(unsaved && !busy, undefined, {
        title: 'Leave without downloading?',
        description: 'The extended picture has not been downloaded yet and will be lost.',
        leave: 'Leave',
        stay: 'Stay',
    });

    const ratio = FRAMES.find((f) => f.id === frame)?.ratio;
    const sides: Sides = !source
        ? NO_SIDES
        : ratio
          ? sidesForRatio(source.width, source.height, ratio, ANCHORS[place])
          : {
                left: Math.round(custom.left * source.width),
                right: Math.round(custom.right * source.width),
                top: Math.round(custom.top * source.height),
                bottom: Math.round(custom.bottom * source.height),
            };
    const size = source ? outputSize(source.width, source.height, sides) : null;
    const growth = source && size ? (size.width * size.height) / (source.width * source.height) - 1 : 0;
    const nothingToDo = growth <= 0;
    const backdrop =
        tool.model === 'quick' && source ? hasBackdrop(sides, drawnSides(source.width, source.height, sides)) : false;

    const { load } = tool;
    const addFiles = useCallback(
        (files: File[]) => {
            const file = files.find(isImage);
            if (!file) {
                toast.error('Choose an image: PNG, JPEG, WebP, AVIF, GIF or BMP.');
                return;
            }
            if (unsaved && !window.confirm('Replace the picture? The extended one has not been downloaded.')) return;
            void load(file);
        },
        [load, unsaved],
    );
    const dragging = useWindowDrop(addFiles, true);
    const dropzone = useDropzone({
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        accept: { 'image/*': [] },
    });

    const sideways = growsSideways(sides);
    const placeOptions: [Place, string][] = sideways
        ? [
              ['start', 'Picture on the left'],
              ['center', 'Centred'],
              ['end', 'Picture on the right'],
          ]
        : [
              ['start', 'Picture at the top'],
              ['center', 'Centred'],
              ['end', 'Picture at the bottom'],
          ];

    return (
        <div className="w-full space-y-6">
            {!source ? (
                <section className="space-y-4" aria-label="Image">
                    <StartSheet
                        dropzone={{ ...dropzone, isDragActive: dragging }}
                        title="Drop a photo here"
                        hint="PNG, JPEG, WebP or AVIF. Use pictures you have the right to edit; they stay on this device"
                        action="Choose a photo"
                        scene={<ExtendPhotoScene />}
                        onFiles={addFiles}
                        sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                    />
                    {tool.error && !source && (
                        <p role="alert" className="text-[0.9375rem] text-error-600">
                            {tool.error}
                        </p>
                    )}
                </section>
            ) : (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="tool-stage min-w-0 space-y-4" aria-label="Image">
                        {result && (
                            <div className="space-y-3">
                                <h2 className="text-xl font-semibold text-ink">Check the result</h2>
                                <CompareView
                                    before={result.beforeUrl}
                                    after={result.afterUrl}
                                    width={result.canvas.width}
                                    height={result.canvas.height}
                                    zoom="fit"
                                    checkerboard
                                    beforeAlt="Before: the picture in its new frame, with the new area empty"
                                    afterAlt="After: the new area filled in"
                                />
                                <p className="text-[0.9375rem] text-gray-600">
                                    The new area is made up by the model. Check faces, text and edges before you use it,
                                    and say the picture was edited where that matters.
                                </p>
                            </div>
                        )}
                        {size && (
                            <>
                                <FramePreview source={source} sides={sides} />
                                <p className="text-gray-600 tabular-nums">
                                    {source.width} × {source.height} px → {size.width} × {size.height} px
                                    {!nothingToDo && ` · ${Math.round(growth * 100)}% new area`}
                                </p>
                                {nothingToDo && (
                                    <p className="text-[0.9375rem] text-gray-600">
                                        The picture already has this shape. Pick another shape, or Custom to add room
                                        around it.
                                    </p>
                                )}
                            </>
                        )}
                        <AddFiles dropzone={{ ...dropzone, isDragActive: dragging }} label="Choose another image" />
                    </section>
                    {size && (
                        <div className="tool-side min-w-0 space-y-5">
                            <h2 className="text-xl font-semibold text-ink">Choose the new frame</h2>
                            <div>
                                <fieldset disabled={busy}>
                                    <Choices
                                        showLegend
                                        legend="Shape"
                                        name="extend-frame"
                                        value={frame}
                                        options={FRAMES.map((option) => ({ value: option.id, label: option.label }))}
                                        onChange={setFrame}
                                    />
                                </fieldset>
                                <p className="text-[0.9375rem] text-gray-600">
                                    {FRAMES.find((option) => option.id === frame)?.hint}
                                </p>
                            </div>

                            {ratio && !nothingToDo && (
                                <Choices
                                    showLegend
                                    legend="Where the picture sits"
                                    name="extend-place"
                                    options={placeOptions.map(([value, label]) => ({ value, label }))}
                                    value={place}
                                    onChange={setPlace}
                                />
                            )}
                            {!ratio && (
                                <fieldset className="space-y-2" disabled={busy}>
                                    <legend className="mb-1.5 text-[0.9375rem] font-medium text-ink">
                                        Add to each side, as a share of the picture
                                    </legend>
                                    {SIDE_LABELS.map(([side, label]) => (
                                        <div key={side} className="space-y-1">
                                            <div className="flex items-baseline justify-between">
                                                <span id={`extend-${side}`} className="text-[0.9375rem] text-ink">
                                                    {label}
                                                </span>
                                                <span className="text-gray-600">
                                                    {Math.round(custom[side] * 100)}% · {sides[side]} px
                                                </span>
                                            </div>
                                            <Slider
                                                aria-labelledby={`extend-${side}`}
                                                className="py-3"
                                                min={0}
                                                max={MAX_SIDE_SHARE}
                                                step={0.05}
                                                value={[custom[side]]}
                                                onValueChange={([value]) => setCustom((c) => ({ ...c, [side]: value }))}
                                            />
                                        </div>
                                    ))}
                                </fieldset>
                            )}
                            {backdrop && (
                                <p className="text-gray-700">
                                    This is a big change. The model draws new scenery close to the picture, and the
                                    outer part becomes a soft blurred background made from the picture, the way stories
                                    and reels fill a tall frame. Invented scenery that far out would look smeared.
                                </p>
                            )}
                            <fieldset className="space-y-1.5" disabled={busy}>
                                <legend className="mb-1 font-medium text-ink">Model</legend>
                                <div className="space-y-1">
                                    {(Object.keys(EXTEND_MODELS) as ExtendModel[]).map((id) => (
                                        <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                                            <input
                                                type="radio"
                                                name="extend-model"
                                                checked={tool.model === id}
                                                onChange={() => tool.setModel(id)}
                                                className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                                            />
                                            <span className="min-w-0">
                                                <span className="block font-medium text-ink">
                                                    {EXTEND_MODELS[id].label}
                                                </span>
                                                <span className="block text-[0.9375rem] text-gray-600">
                                                    {EXTEND_MODELS[id].hint}
                                                </span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                            {tool.model === 'quick' ? (
                                <fieldset className="space-y-1.5" disabled={busy}>
                                    <legend className="mb-1 font-medium text-ink">Detail</legend>
                                    <div className="space-y-1">
                                        {(Object.keys(DETAILS) as Detail[]).map((id) => (
                                            <label
                                                key={id}
                                                className="flex min-h-11 cursor-pointer items-start gap-3 py-1"
                                            >
                                                <input
                                                    type="radio"
                                                    name="extend-detail"
                                                    checked={detail === id}
                                                    onChange={() => tool.setDetail(id)}
                                                    className="mt-1 size-[1.125rem] shrink-0 accent-primary"
                                                />
                                                <span className="min-w-0">
                                                    <span className="block font-medium text-ink">
                                                        {DETAILS[id].label}
                                                    </span>
                                                    <span className="block text-[0.9375rem] text-gray-600">
                                                        {DETAILS[id].hint}
                                                    </span>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </fieldset>
                            ) : (
                                <p className="text-[0.9375rem] text-gray-600">
                                    Best needs WebGPU and a graphics card with about 3 GB free. It draws at about{' '}
                                    {DIFFUSION.longSide} pixels on the long side, so a large result is softer away from
                                    the picture. Each run draws a different version. The model comes under the{' '}
                                    <a
                                        className="font-medium text-primary-800 underline underline-offset-2"
                                        href={DIFFUSION.licenceUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        CreativeML OpenRAIL-M licence
                                    </a>
                                    : do not use it to break the law, harm children, harass or defame people, or make
                                    misleading content meant to hurt someone.
                                </p>
                            )}
                            <DownloadRows
                                ids={[EXTEND_MODELS[tool.model].downloadId]}
                                compact
                                className="border-t border-dashed border-gray-200 pt-4"
                            />

                            {activity && <ActivityLine activity={activity} onCancel={tool.cancel} />}
                            {tool.error && (
                                <p role="alert" className="text-[0.9375rem] text-error-600">
                                    {tool.error}
                                </p>
                            )}
                            <div className={cn('flex flex-wrap items-center gap-3', !result && 'tool-action')}>
                                <button
                                    type="button"
                                    className={result ? 'btn-secondary' : 'btn-primary'}
                                    disabled={nothingToDo || busy || !tool.modelReady}
                                    onClick={() => void tool.extend(sides)}
                                >
                                    <ArrowsOutSimple weight="bold" aria-hidden />
                                    Extend
                                </button>
                            </div>
                            {result && (
                                <div className="space-y-5 border-t border-dashed border-gray-300 pt-5">
                                    <ImageSave
                                        name="extend"
                                        disabled={busy}
                                        exportImage={tool.exportImage}
                                        onSaved={tool.markSaved}
                                    >
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            disabled={busy}
                                            onClick={() => {
                                                setFrame('custom');
                                                tool.continueFromResult();
                                            }}
                                        >
                                            Grow this result further
                                        </button>
                                        <span className="text-gray-600 tabular-nums">
                                            {result.canvas.width} × {result.canvas.height} px
                                        </span>
                                    </ImageSave>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
