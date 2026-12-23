'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { save } from '@/lib/batch-download';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { useDropzone } from '@/lib/file-drop';
import { FACE_MESH_DOWNLOAD, type Face } from '@/lib/face-landmarks/landmarker';
import { drawPixels, fullPixels, isImage, openPhoto, scalePoints, type Photo } from '@/lib/face-landmarks/photo';
import { useFaces } from '@/lib/face-landmarks/use-faces';
import { warp } from '@/lib/face-landmarks/warp';
import { cn } from '@/lib/utils';
import { expressionControls, isNeutral, NEUTRAL, PRESETS, sameExpression, type Expression } from '../lib/expression';
import { FaceExpressionScene } from './face-expression-scene';

const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/jpeg', 'JPEG'],
    ['image/png', 'PNG'],
    ['image/webp', 'WebP'],
];

const SETTINGS: { key: keyof Expression; label: string; min: number; max: number; less: string; more: string }[] = [
    { key: 'smile', label: 'Smile', min: -1, max: 1, less: 'Frown', more: 'Smile' },
    { key: 'eyesOpen', label: 'Eye opening', min: -0.6, max: 1, less: 'Narrower', more: 'Wider open' },
    { key: 'eyeSize', label: 'Eye size', min: -0.6, max: 1, less: 'Smaller', more: 'Larger' },
    { key: 'brows', label: 'Brows', min: -1, max: 1, less: 'Lower', more: 'Raised' },
];

/** Warps the chosen faces of `pixels`, whose points are `scale` times the full-size ones. */
function applyExpression(pixels: ImageData, faces: Face[], scale: number, expression: Expression): ImageData {
    const target = new ImageData(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height);
    for (const face of faces) warp(pixels, target, expressionControls(scalePoints(face, scale), expression));
    return target;
}

const PRESET_THUMB = 112;

/** Each preset drawn on one face of the preview, so the choices can be seen side by side. */
function presetPictures(photo: Photo, face: Face): string[] {
    const { x, y, width, height } = face.box;
    const side = Math.max(width, height) * 1.25 * photo.scale;
    const left = (x + width / 2) * photo.scale - side / 2;
    const top = (y + height / 2) * photo.scale - side / 2;
    const source = createCanvas(photo.preview.width, photo.preview.height);
    const out = createCanvas(PRESET_THUMB, PRESET_THUMB);
    return PRESETS.map(({ expression }) => {
        drawPixels(source, applyExpression(photo.preview, [face], photo.scale, expression));
        context2d(out).drawImage(source, left, top, side, side, 0, 0, PRESET_THUMB, PRESET_THUMB);
        return out.toDataURL('image/jpeg', 0.85);
    });
}

/** A preset picture made on this page as a data URL, which next/image cannot optimise. */
function PresetImage({ src }: { src: string }) {
    // eslint-disable-next-line @next/next/no-img-element -- a data URL made on this page
    return <img src={src} alt="" className="size-full object-cover" />;
}

function SettingSlider({
    label,
    min,
    max,
    less,
    more,
    value,
    onChange,
}: {
    label: string;
    min: number;
    max: number;
    less: string;
    more: string;
    value: number;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <div className="space-y-1">
            <div className="flex items-baseline justify-between">
                <span id={id} className="font-medium text-ink">
                    {label}
                </span>
                <span className="text-gray-600 tabular-nums">
                    {value > 0 ? '+' : ''}
                    {Math.round(value * 100)}
                </span>
            </div>
            <Slider
                aria-labelledby={id}
                className="py-3"
                min={min}
                max={max}
                step={0.05}
                value={[value]}
                onValueChange={([next]) => onChange(next)}
            />
            <div className="flex justify-between text-[0.9375rem] text-gray-600" aria-hidden>
                <span>{less}</span>
                <span>{more}</span>
            </div>
        </div>
    );
}

export function FaceExpression() {
    const [photo, setPhoto] = useState<Photo | null>(null);
    const [expression, setExpression] = useState<Expression>(NEUTRAL);
    const [chosen, setChosen] = useState('all');
    const [format, setFormat] = useState<OutputFormat>('image/jpeg');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const previewRef = useRef<HTMLCanvasElement>(null);
    const { ready, search } = useFaces(photo?.full ?? null);
    const faces = useMemo(() => (search.state === 'found' ? search.faces : []), [search]);
    const edited = useMemo(
        () => (chosen === 'all' ? faces : faces.filter((_, index) => String(index) === chosen)),
        [faces, chosen],
    );

    useEffect(() => {
        if (!photo) return;
        return () => URL.revokeObjectURL(photo.url);
    }, [photo]);

    useEffect(() => {
        const canvas = previewRef.current;
        if (!photo || !canvas) return;
        drawPixels(canvas, applyExpression(photo.preview, edited, photo.scale, expression));
    }, [photo, edited, expression]);

    const addFiles = useCallback((files: File[]) => {
        const file = files.find(isImage);
        if (!file) {
            toast.error('Choose an image: PNG, JPEG, WebP, AVIF, GIF or BMP.');
            return;
        }
        setError(null);
        setExpression(NEUTRAL);
        setChosen('all');
        openPhoto(file).then(setPhoto, (problem: unknown) =>
            setError(isMemoryError(problem) ? TOO_LARGE : problem instanceof Error ? problem.message : TOO_LARGE),
        );
    }, []);
    const dragging = useWindowDrop(addFiles, true);
    const dropzone = useDropzone({
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        accept: { 'image/*': [] },
    });

    const download = async () => {
        if (!photo) return;
        setSaving(true);
        try {
            const result = applyExpression(fullPixels(photo), edited, 1, expression);
            const out = createCanvas(result.width, result.height);
            drawPixels(out, result);
            const file = await exportCanvas(out, photo.name, 'expression', format, 0.92);
            save(file.blob, file.name);
        } catch (problem) {
            toast.error(
                isMemoryError(problem)
                    ? TOO_LARGE
                    : problem instanceof Error
                      ? problem.message
                      : 'The file could not be saved.',
            );
        } finally {
            setSaving(false);
        }
    };

    const presetFace = edited[0] ?? null;
    const pictures = useMemo(() => (photo && presetFace ? presetPictures(photo, presetFace) : []), [photo, presetFace]);
    const activePreset = PRESETS.find((preset) => sameExpression(preset.expression, expression))?.id ?? null;

    const faceOptions: [string, string][] = [
        ['all', 'Every face'],
        ...faces.map((_, index): [string, string] => [String(index), `Face ${index + 1}`]),
    ];

    return (
        <div className="w-full space-y-6">
            {!photo ? (
                <section className="space-y-4" aria-label="Photo">
                    <StartSheet
                        dropzone={{ ...dropzone, isDragActive: dragging }}
                        title="Drop a photo with a face here"
                        hint="PNG, JPEG, WebP or AVIF, up to 40 megapixels. It stays on this device"
                        action="Choose a photo"
                        scene={<FaceExpressionScene />}
                        onFiles={addFiles}
                    />
                    {!ready && (
                        <div className="panel p-4">
                            <DownloadRows ids={[FACE_MESH_DOWNLOAD]} />
                        </div>
                    )}
                    {error && (
                        <p role="alert" className="text-[0.9375rem] text-error-600">
                            {error}
                        </p>
                    )}
                </section>
            ) : (
                <div className="grid items-start gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                    <section className="tool-stage min-w-0 space-y-4" aria-label="Photo">
                        <p className="text-[0.9375rem] text-gray-700" role="status">
                            {search.state === 'waiting' && 'Download the face points above to start.'}
                            {search.state === 'finding' && 'Finding faces…'}
                            {search.state === 'failed' && search.message}
                            {search.state === 'found' &&
                                (faces.length === 0
                                    ? 'No face was found. Try a photo where the face is larger and turned to the camera.'
                                    : `${faces.length} ${faces.length === 1 ? 'face' : 'faces'} found.`)}
                        </p>
                        <CompareView
                            before={photo.url}
                            after={<canvas ref={previewRef} className="block size-full" />}
                            width={photo.full.width}
                            height={photo.full.height}
                            zoom="fit"
                            beforeAlt="Before: the original photo"
                            afterAlt="After: the photo with the new expression"
                        />
                        {faces.length > 1 && (
                            <Choices
                                showLegend
                                legend="Change"
                                name="expression-face"
                                options={faceOptions.map(([value, label]) => ({ value, label }))}
                                value={chosen}
                                onChange={setChosen}
                            />
                        )}
                        {pictures.length > 0 && (
                            <fieldset className="space-y-2">
                                <legend className="mb-1 font-medium text-ink">
                                    Expression{activePreset ? '' : ': your own mix'}
                                </legend>
                                <div className="flex gap-3 overflow-x-auto pb-1">
                                    {PRESETS.map((preset, index) => (
                                        <label
                                            key={preset.id}
                                            className="flex w-28 shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-lg has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                                        >
                                            <input
                                                type="radio"
                                                name="expression-preset"
                                                className="sr-only"
                                                checked={activePreset === preset.id}
                                                onChange={() => setExpression(preset.expression)}
                                            />
                                            <span
                                                className={cn(
                                                    'block size-28 overflow-hidden rounded-lg border-2 transition-colors',
                                                    activePreset === preset.id
                                                        ? 'border-primary'
                                                        : 'border-transparent hover:border-primary-600/50',
                                                )}
                                            >
                                                <PresetImage src={pictures[index]} />
                                            </span>
                                            <span className="font-medium text-ink">{preset.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        )}
                        <AddFiles dropzone={{ ...dropzone, isDragActive: dragging }} label="Choose another photo" />
                    </section>
                    <div className="tool-side min-w-0 space-y-5">
                        <h2 className="text-xl font-semibold text-ink">Adjust and download</h2>
                        {!ready && <DownloadRows ids={[FACE_MESH_DOWNLOAD]} />}
                        {error && (
                            <p role="alert" className="text-[0.9375rem] text-error-600">
                                {error}
                            </p>
                        )}
                        <div className="space-y-4">
                            {SETTINGS.map(({ key, ...setting }) => (
                                <SettingSlider
                                    key={key}
                                    {...setting}
                                    value={expression[key]}
                                    onChange={(value) => setExpression((current) => ({ ...current, [key]: value }))}
                                />
                            ))}
                        </div>
                        <p className="text-[0.9375rem] text-gray-600">
                            Faces are numbered from the largest. The changes move the pixels that are there, so they
                            look natural in small steps. A closed eye cannot be opened this way: use Fix Closed Eyes
                            with a second shot.
                        </p>
                        <Choices
                            showLegend
                            legend="Format"
                            name="expression-format"
                            options={FORMAT_OPTIONS.map(([value, label]) => ({ value, label }))}
                            value={format}
                            onChange={setFormat}
                        />
                        {format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                        <div className="tool-action flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                className="btn-primary"
                                disabled={saving || isNeutral(expression) || edited.length === 0}
                                onClick={() => void download()}
                            >
                                <DownloadSimple weight="bold" aria-hidden />
                                {saving ? 'Saving' : 'Download'}
                            </button>
                            <button
                                type="button"
                                className="link-action"
                                disabled={isNeutral(expression)}
                                onClick={() => setExpression(NEUTRAL)}
                            >
                                Reset the sliders
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
