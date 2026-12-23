'use client';

import { useId, useMemo, useState, type ReactNode, useCallback } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import {
    ArrowDown,
    ArrowDownLeft,
    ArrowDownRight,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    ArrowUpLeft,
    ArrowUpRight,
    Camera,
    CheckCircle,
    DownloadSimple,
    FlipHorizontal,
} from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { useDropzone, type FileRejection } from '@/lib/file-drop';
import { Fold } from '@/components/shared/fold';
import { Choices } from '@/components/tools/spread';
import { DownloadRows } from '@/components/tools/download-rows';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { save } from '@/lib/batch-download';
import { cn } from '@/lib/utils';
import { BG_MODEL_IDS, BG_MODELS } from '@/features/background-remover/constants';
import type { BgModelId } from '@/features/background-remover/types';
import {
    COLOUR_MODE_OPTIONS,
    DEFAULT_LOOK,
    HARMONIZE_MODEL,
    FORMAT_OPTIONS,
    JPEG_QUALITY,
    SAVE_BLEND_PIXELS,
    SCALE_RANGE,
    type ColourMode,
    type OutputFormat,
} from '../constants';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useBlend } from '../hooks/use-blend';
import { useCutout } from '../hooks/use-cutout';
import {
    alignedPlacement,
    defaultPlacement,
    drawComposite,
    outputScale,
    resize,
    shadowOf,
    type Look,
    type Placement,
} from '../lib/composite';
import { buildLayers, prepare } from '../lib/layers';
import { CameraCapture } from './camera-capture';
import { PhotoCompositorScene } from './photo-compositor-scene';
import { Stage } from './stage';

interface Background {
    file: File;
    bitmap: ImageBitmap;
}

const ACCEPT = { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.avif'] };
const ENTER = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.24 } };

const baseName = (file: File) => file.name.replace(/\.[^/.]+$/, '');
const percent = (value: number) => `${Math.round(value * 100)}%`;
/** Marks a value the scene's light chose, as opposed to one the person set. */
const withAuto = (text: string, override: number | null) => (override === null ? `${text} · auto` : text);

/** Where the cast shadow falls on the picture, one button per direction; the middle follows the light. */
const DIRECTIONS: { angle: number; label: string; Icon: Icon }[] = [
    { angle: 315, label: 'Up and left', Icon: ArrowUpLeft },
    { angle: 0, label: 'Up, away from the camera', Icon: ArrowUp },
    { angle: 45, label: 'Up and right', Icon: ArrowUpRight },
    { angle: 270, label: 'Left', Icon: ArrowLeft },
    { angle: 90, label: 'Right', Icon: ArrowRight },
    { angle: 225, label: 'Down and left', Icon: ArrowDownLeft },
    { angle: 180, label: 'Down, toward the camera', Icon: ArrowDown },
    { angle: 135, label: 'Down and right', Icon: ArrowDownRight },
];

const nearest = (angle: number) =>
    DIRECTIONS.reduce((best, next) => {
        const gap = (a: number) => Math.min(Math.abs(a - angle), 360 - Math.abs(a - angle));
        return gap(next.angle) < gap(best.angle) ? next : best;
    }).angle;

function ShadowDirection({
    value,
    auto,
    onChange,
}: {
    value: number | null;
    /** The direction the scene's light suggests. */
    auto: number;
    onChange: (angle: number | null) => void;
}) {
    const picked = value ?? nearest(auto);
    const cell = (angle: number, label: string, Icon: Icon) => (
        <Button
            key={angle}
            variant="outline"
            size="icon"
            aria-label={label}
            aria-pressed={value === angle}
            className={cn(
                'size-11',
                value === angle && 'border-primary bg-primary-50 text-primary',
                value === null && picked === angle && 'border-dashed border-primary',
            )}
            onClick={() => onChange(angle)}
        >
            <Icon weight="bold" aria-hidden />
        </Button>
    );
    return (
        <fieldset className="space-y-2">
            <legend className="font-medium text-ink">Shadow falls toward</legend>
            <div className="flex items-center gap-4">
                <div className="grid shrink-0 grid-cols-[repeat(3,2.75rem)] gap-1">
                    {DIRECTIONS.slice(0, 4).map((d) => cell(d.angle, d.label, d.Icon))}
                    <Button
                        variant="outline"
                        aria-pressed={value === null}
                        className={cn('size-11 px-0', value === null && 'border-primary bg-primary-50 text-primary')}
                        onClick={() => onChange(null)}
                    >
                        Auto
                    </Button>
                    {DIRECTIONS.slice(4).map((d) => cell(d.angle, d.label, d.Icon))}
                </div>
                <p className="text-gray-600">
                    {value === null
                        ? 'Auto guesses from the photo’s light (dashed). Match the shadows already in the photo.'
                        : 'Pick the way the other shadows in the photo fall.'}
                </p>
            </div>
        </fieldset>
    );
}

/** The dropzone rules both photos share. */
function usePhotoDrop(onFile: (file: File) => void) {
    return useDropzone({
        accept: ACCEPT,
        multiple: false,
        onDrop: (files: File[]) => files[0] && onFile(files[0]),
        onDropRejected: (rejections: FileRejection[]) =>
            toast.error(`${rejections[0]?.file.name ?? 'That file'} is not a picture`, {
                description: 'Use a PNG, JPEG, WebP or AVIF image.',
            }),
    });
}

function PhotoSlot({
    label,
    hint,
    file,
    onFile,
    children,
}: {
    label: string;
    hint: string;
    file: File | null;
    onFile: (file: File) => void;
    children?: ReactNode;
}) {
    const dropzone = usePhotoDrop(onFile);
    return (
        <div className="min-w-0 space-y-3">
            <p className="text-base font-medium text-ink">{label}</p>
            {file && <Print file={file} />}
            <p className="truncate text-gray-600">{file ? file.name : hint}</p>
            <AddFiles dropzone={dropzone} label={file ? 'Choose another photo' : 'Choose a photo'} />
            {children}
        </div>
    );
}

/** A large look at a chosen photo, before the two are put together. */
function Print({ file }: { file: File }) {
    const show = useCallback(
        (node: HTMLDivElement | null) => {
            if (!node) return;
            const url = URL.createObjectURL(file);
            node.style.backgroundImage = `url("${url}")`;
            return () => URL.revokeObjectURL(url);
        },
        [file],
    );
    return (
        <div ref={show} role="img" aria-label={file.name} className="aspect-[4/3] bg-contain bg-left bg-no-repeat" />
    );
}

/** The one download a cut-out needs, shown where it is needed. */
function ModelDownload({ id }: { id: BgModelId }) {
    return (
        <div className="space-y-2">
            <p className="text-ink">
                To cut out the person, download the model once under Models and engines above. It stays on this device.
            </p>
            <DownloadRows ids={[`bg-${id}`]} compact />
        </div>
    );
}

function SettingSlider({
    label,
    value,
    display,
    min,
    max,
    step,
    onChange,
}: {
    label: string;
    value: number;
    display: string;
    min: number;
    max: number;
    step: number;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <div className="space-y-1">
            <div className="flex items-baseline justify-between">
                <span id={id} className="font-medium text-ink">
                    {label}
                </span>
                <span className="text-gray-600 tabular-nums">{display}</span>
            </div>
            <Slider
                aria-labelledby={id}
                className="py-3"
                min={min}
                max={max}
                step={step}
                value={[value]}
                onValueChange={([next]) => onChange(next)}
            />
        </div>
    );
}

export function PhotoCompositor() {
    const cut = useCutout();
    const { image, cutout, modelStatus, modelSaved } = cut;
    const [background, setBackground] = useState<Background | null>(null);
    const [look, setLook] = useState<Look>(DEFAULT_LOOK);
    const [format, setFormat] = useState<OutputFormat>('image/png');
    const [camera, setCamera] = useState(false);
    // The second camera photo shares the first one's frame, so its cut-out starts exactly in place.
    const [aligned, setAligned] = useState<File | null>(null);
    const [colourMode, setColourMode] = useState<ColourMode>('ai');
    const aiSaved = useDownloaded(HARMONIZE_MODEL.downloadId);
    // The AI colours only run once their model is saved; until then the quick match stands in.
    const ai = colourMode === 'ai' && aiSaved;
    const [saving, setSaving] = useState(false);
    // A placement belongs to one subject and background pair; a new pair starts from the default.
    const [moved, setMoved] = useState<{ cutout: ImageBitmap; background: ImageBitmap; placement: Placement } | null>(
        null,
    );

    const chooseBackground = async (file: File) => {
        try {
            const bitmap = await createImageBitmap(file);
            background?.bitmap.close();
            setBackground({ file, bitmap });
        } catch {
            toast.error(`${file.name} could not be opened`, { description: 'Try saving it as JPEG or PNG first.' });
        }
    };

    const personDrop = usePhotoDrop(cut.setSubject);

    const prepared = useMemo(
        () => (cutout && background ? prepare(cutout, background.bitmap) : null),
        [cutout, background],
    );
    const layers = useMemo(
        () =>
            prepared && background
                ? {
                      background: background.bitmap,
                      ...buildLayers(prepared, { match: look.match, feather: look.feather }),
                  }
                : null,
        [prepared, background, look.match, look.feather],
    );

    const placement = useMemo(() => {
        if (!cutout || !prepared || !background) return null;
        if (moved?.cutout === cutout && moved.background === background.bitmap) return moved.placement;
        if (aligned && image?.originalFile === aligned) return alignedPlacement(background.bitmap, prepared.frame);
        return defaultPlacement(prepared.base, background.bitmap, prepared.frame.height);
    }, [cutout, prepared, background, moved, aligned, image]);

    const place = (next: Placement) => {
        if (cutout && background) setMoved({ cutout, background: background.bitmap, placement: next });
    };

    const { patch, blending, run } = useBlend(layers, placement, look, ai);
    const shadow = layers ? shadowOf(look, layers.light) : null;

    const isDefault =
        (Object.keys(DEFAULT_LOOK) as (keyof Look)[]).every((key) => look[key] === DEFAULT_LOOK[key]) &&
        (!moved || moved.cutout !== cutout);

    const resetAll = () => {
        setLook(DEFAULT_LOOK);
        setMoved(null);
    };

    const output = background ? outputScale(background.bitmap) : 1;
    const outputSize = background
        ? `${Math.round(background.bitmap.width * output)} × ${Math.round(background.bitmap.height * output)} px`
        : '';

    const download = async () => {
        if (!layers || !placement || !image || !background) return;
        setSaving(true);
        try {
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(background.bitmap.width * output);
            canvas.height = Math.round(background.bitmap.height * output);
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('This browser cannot draw pictures.');
            // The download gets its own blend at full size; the preview's is smaller.
            const full = await run(layers, placement, look, ai, SAVE_BLEND_PIXELS, output);
            drawComposite(ctx, layers, placement, look, output, full);
            const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob(resolve, format, format === 'image/jpeg' ? JPEG_QUALITY : undefined),
            );
            if (!blob) throw new Error('The browser could not save a picture this large.');
            save(blob, `${baseName(image.originalFile)}-composite.${format === 'image/png' ? 'png' : 'jpg'}`);
        } catch (error) {
            toast.error('Could not save the picture', {
                description: error instanceof Error ? error.message : 'Try JPEG or a smaller background.',
            });
        } finally {
            setSaving(false);
        }
    };

    const subjectStatus = (() => {
        if (!image) return null;
        if (!modelSaved) return <ModelDownload id={modelStatus.modelId} />;
        if (modelStatus.error || image.status === 'error') {
            const detailed = modelStatus.modelId === 'detailed';
            return (
                <div className="space-y-2" role="alert">
                    <p className="text-error-600">
                        {detailed
                            ? 'High detail could not run on this device. Standard works on phones and older computers.'
                            : `${image.error ?? modelStatus.error}. Try again.`}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {detailed && (
                            <button type="button" className="btn-secondary" onClick={() => cut.selectModel('standard')}>
                                Use Standard
                            </button>
                        )}
                        <button type="button" className="btn-secondary" onClick={cut.retry}>
                            Try again
                        </button>
                    </div>
                </div>
            );
        }
        if (image.status === 'cancelled') {
            return (
                <div className="flex flex-wrap items-center gap-3">
                    <p className="text-gray-600">Cut-out cancelled</p>
                    <button type="button" className="btn-secondary" onClick={cut.retry}>
                        Try again
                    </button>
                </div>
            );
        }
        if (cutout) {
            return (
                <p className="flex items-center gap-2 text-ink">
                    <CheckCircle weight="fill" className="size-4 text-green-700" aria-hidden />
                    Subject cut out
                </p>
            );
        }
        const loading = modelStatus.isLoading && modelStatus.progress < 100;
        return (
            <div className="space-y-2" role="status" aria-live="polite">
                <div className="flex items-center justify-between gap-4">
                    <p className="text-ink">
                        {loading ? (
                            <>
                                Loading the model <span className="text-gray-600">{modelStatus.progress}%</span>
                            </>
                        ) : (
                            'Cutting out the subject'
                        )}
                    </p>
                    <button type="button" className="btn-secondary" onClick={cut.cancel}>
                        Cancel
                    </button>
                </div>
                <Progress value={loading ? modelStatus.progress : undefined} aria-label="Cut-out progress" />
            </div>
        );
    })();

    const quality = (
        <Fold label={`Cut-out quality: ${BG_MODELS[modelStatus.modelId].label}`}>
            <fieldset
                className="space-y-1 pb-4 disabled:opacity-60"
                disabled={modelStatus.isLoading || image?.status === 'processing'}
            >
                <legend className="sr-only">Cutout model</legend>
                {BG_MODEL_IDS.map((id: BgModelId) => (
                    <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                        <input
                            type="radio"
                            name="cutout-model"
                            className="mt-1 size-[1.125rem] accent-primary"
                            checked={modelStatus.modelId === id}
                            onChange={() => cut.selectModel(id)}
                        />
                        <span>
                            <span className="block font-medium text-ink">{BG_MODELS[id].label}</span>
                            <span className="block text-[0.9375rem] text-gray-600">
                                {BG_MODELS[id].requiresWebGpu
                                    ? 'Finer hair and edges. Needs a strong computer'
                                    : 'Works on any device, phones too'}
                            </span>
                        </span>
                    </label>
                ))}
            </fieldset>
        </Fold>
    );

    if (!camera && !image && !background) {
        return (
            <div className="w-full space-y-6">
                <StartSheet
                    dropzone={personDrop}
                    title="Drop a photo of the person"
                    hint="Or of an object. PNG, JPEG, WebP or AVIF. You choose the scene it joins next"
                    action="Choose a photo"
                    scene={<PhotoCompositorScene />}
                    onFiles={([file]) => cut.setSubject(file)}
                    sample={{ label: 'Try a NASA photo', files: ['photo'] }}
                    drive={false}
                >
                    <button type="button" className="link-action" onClick={() => setCamera(true)}>
                        Take both with the camera
                    </button>
                </StartSheet>
                {quality}
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <section className="space-y-5" aria-labelledby="compositor-photos">
                <h2 id="compositor-photos" className="text-xl font-semibold text-ink">
                    Two photos
                </h2>
                {camera ? (
                    <CameraCapture
                        onFirst={(file) => {
                            // One cut-out serves both photos: the first person's outline, then the second person.
                            void chooseBackground(file);
                            cut.setSubject(file);
                        }}
                        outline={cutout}
                        modelSaved={modelSaved}
                        onSecond={(file) => {
                            setAligned(file);
                            cut.setSubject(file);
                        }}
                        onClose={() => setCamera(false)}
                    />
                ) : (
                    <>
                        <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
                            <PhotoSlot
                                label="Person or object to add"
                                hint="Cut out of its own photo"
                                file={image?.originalFile ?? null}
                                onFile={cut.setSubject}
                            >
                                {subjectStatus}
                            </PhotoSlot>
                            <PhotoSlot
                                label="Photo to add it to"
                                hint="The scene it joins"
                                file={background?.file ?? null}
                                onFile={(file) => void chooseBackground(file)}
                            />
                        </div>
                        <div className="space-y-1">
                            <button type="button" className="link-action" onClick={() => setCamera(true)}>
                                <Camera weight="bold" className="size-4" aria-hidden />
                                Or take both with the camera
                            </button>
                            <p className="text-gray-600">
                                Photo one person, then swap: the second is guided by the first one&rsquo;s outline.
                            </p>
                        </div>
                    </>
                )}
                {camera && !modelSaved && <ModelDownload id={modelStatus.modelId} />}
                {quality}
            </section>

            {!camera && layers && placement && background && (
                <motion.section
                    {...ENTER}
                    className="space-y-4 border-t border-dashed border-gray-300 pt-5"
                    aria-labelledby="compositor-place"
                >
                    <h2 id="compositor-place" className="text-xl font-semibold text-ink">
                        Place it
                    </h2>
                    <div className="flex flex-col gap-x-10 gap-y-6 min-[54rem]:grid min-[54rem]:grid-cols-[minmax(0,1fr)_19rem] min-[54rem]:items-start">
                        <div className="sticky top-24 z-10 min-w-0 space-y-2 bg-surface pb-2">
                            {/* The preview stays in view while the settings scroll. */}
                            <Stage layers={layers} placement={placement} look={look} patch={patch} onChange={place} />
                            <p className="text-gray-600">
                                Drag to move, drag the corner to resize.{' '}
                                <span role="status" aria-live="polite" className="text-ink">
                                    {blending ? 'Blending in…' : 'Blended'}
                                </span>
                            </p>
                        </div>
                        <div className="tool-side space-y-2">
                            <SettingSlider
                                label="Size"
                                value={placement.scale}
                                display={percent(placement.scale)}
                                min={SCALE_RANGE[0]}
                                max={SCALE_RANGE[1]}
                                step={0.01}
                                onChange={(scale) => place(resize(placement, layers.subject, background.bitmap, scale))}
                            />
                            <button
                                type="button"
                                className="btn-secondary aria-pressed:bg-washi-deep"
                                aria-pressed={placement.flip}
                                onClick={() => place({ ...placement, flip: !placement.flip })}
                            >
                                <FlipHorizontal weight="bold" className="size-4" aria-hidden />
                                Flip
                            </button>
                            <ShadowDirection
                                value={look.shadowAngle}
                                auto={layers.light.angle}
                                onChange={(shadowAngle) => setLook((prev) => ({ ...prev, shadowAngle }))}
                            />
                            <Fold label="Fine-tune the look">
                                <div className="space-y-2 pb-4">
                                    <SettingSlider
                                        label="Turn"
                                        value={placement.rotation}
                                        display={`${placement.rotation}°`}
                                        min={-180}
                                        max={180}
                                        step={1}
                                        onChange={(rotation) => place({ ...placement, rotation })}
                                    />
                                    <div className="space-y-2 border-t border-dashed border-gray-300 pt-3">
                                        <Choices
                                            showLegend
                                            legend="Colour match"
                                            name="colour-mode"
                                            options={COLOUR_MODE_OPTIONS.map(([value, label]) => ({ value, label }))}
                                            value={colourMode}
                                            onChange={setColourMode}
                                        />
                                        {colourMode === 'ai' && !aiSaved && (
                                            <>
                                                <p className="text-gray-600">
                                                    Download the model to let it relight the colours. The quick match is
                                                    used until then.
                                                </p>
                                                <DownloadRows ids={[HARMONIZE_MODEL.downloadId]} compact />
                                            </>
                                        )}
                                    </div>
                                    <div className="border-t border-dashed border-gray-300 pt-2">
                                        <SettingSlider
                                            label="Match colours"
                                            value={look.match}
                                            display={percent(look.match)}
                                            min={0}
                                            max={1}
                                            step={0.05}
                                            onChange={(match) => setLook((prev) => ({ ...prev, match }))}
                                        />
                                        <SettingSlider
                                            label="Soft edge"
                                            value={look.feather}
                                            display={percent(look.feather)}
                                            min={0}
                                            max={1}
                                            step={0.05}
                                            onChange={(feather) => setLook((prev) => ({ ...prev, feather }))}
                                        />
                                        <SettingSlider
                                            label="Blend edges"
                                            value={look.edges}
                                            display={percent(look.edges)}
                                            min={0}
                                            max={1}
                                            step={0.05}
                                            onChange={(edges) => setLook((prev) => ({ ...prev, edges }))}
                                        />
                                        <SettingSlider
                                            label="Light wrap"
                                            value={look.wrap}
                                            display={percent(look.wrap)}
                                            min={0}
                                            max={1}
                                            step={0.05}
                                            onChange={(wrap) => setLook((prev) => ({ ...prev, wrap }))}
                                        />
                                        <SettingSlider
                                            label="Match focus and grain"
                                            value={look.grain}
                                            display={percent(look.grain)}
                                            min={0}
                                            max={1}
                                            step={0.05}
                                            onChange={(grain) => setLook((prev) => ({ ...prev, grain }))}
                                        />
                                    </div>
                                    <div className="border-t border-dashed border-gray-300 pt-2">
                                        <SettingSlider
                                            label="Shadow strength"
                                            value={shadow?.strength ?? 0}
                                            display={withAuto(percent(shadow?.strength ?? 0), look.shadow)}
                                            min={0}
                                            max={1}
                                            step={0.05}
                                            onChange={(value) => setLook((prev) => ({ ...prev, shadow: value }))}
                                        />
                                        <SettingSlider
                                            label="Shadow length"
                                            value={shadow?.length ?? 0}
                                            display={withAuto(percent(shadow?.length ?? 0), look.shadowLength)}
                                            min={0.1}
                                            max={1.5}
                                            step={0.05}
                                            onChange={(value) => setLook((prev) => ({ ...prev, shadowLength: value }))}
                                        />
                                        <SettingSlider
                                            label="Shadow softness"
                                            value={shadow?.softness ?? 0}
                                            display={withAuto(percent(shadow?.softness ?? 0), look.shadowSoftness)}
                                            min={0}
                                            max={1}
                                            step={0.05}
                                            onChange={(value) =>
                                                setLook((prev) => ({ ...prev, shadowSoftness: value }))
                                            }
                                        />
                                    </div>
                                    {!isDefault && (
                                        <button type="button" className="link-action" onClick={resetAll}>
                                            Reset to defaults
                                        </button>
                                    )}
                                </div>
                            </Fold>
                            {/* No box of its own, so Download can stay in view over the whole panel */}
                            <section className="contents space-y-4" aria-labelledby="compositor-save">
                                <h2 id="compositor-save" className="pt-3 text-xl font-semibold text-ink">
                                    Download
                                </h2>
                                <Choices
                                    showLegend
                                    legend="Format"
                                    name="composite-format"
                                    options={FORMAT_OPTIONS.map(([value, label]) => ({ value, label }))}
                                    value={format}
                                    onChange={setFormat}
                                />
                                <div className="tool-action flex flex-wrap items-center gap-x-4 gap-y-2">
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        disabled={saving}
                                        onClick={() => void download()}
                                    >
                                        <DownloadSimple weight="bold" className="size-4" aria-hidden />
                                        {saving ? 'Saving' : 'Download'}
                                    </button>
                                    <span className="text-gray-600">{outputSize}</span>
                                    {output < 1 && (
                                        <span className="text-gray-600">
                                            Scaled down to fit what a browser canvas can hold.
                                        </span>
                                    )}
                                </div>
                            </section>
                        </div>
                    </div>
                </motion.section>
            )}
        </div>
    );
}
