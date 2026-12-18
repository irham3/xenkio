'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DownloadSimple, Plus, UploadSimple, X } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choice as ChoiceField, DriveLinkImport } from '@/components/shared';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { save } from '@/lib/batch-download';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { FACE_MESH_DOWNLOAD, findFaces, type Face } from '@/lib/face-landmarks/landmarker';
import { drawPixels, fullPixels, isImage, openPhoto, scalePoints, type Photo } from '@/lib/face-landmarks/photo';
import { useFaces } from '@/lib/face-landmarks/use-faces';
import { cn } from '@/lib/utils';
import { candidatesFor, suggestion, type Choice, type Shot } from '../lib/choices';
import { eyesClosed, PART_LABELS, swapPart, type Part } from '../lib/swap';

const MAX_SHOTS = 6;
const THUMB = 96;
const PART_OPTIONS = Object.entries(PART_LABELS) as [Part, string][];
const FORMAT_OPTIONS: [OutputFormat, string][] = [
    ['image/jpeg', 'JPEG'],
    ['image/png', 'PNG'],
    ['image/webp', 'WebP'],
];

const errorText = (problem: unknown) =>
    isMemoryError(problem) ? TOO_LARGE : problem instanceof Error ? problem.message : TOO_LARGE;

/** A small square picture of one face, for choosing between faces. */
function faceThumb(photo: Photo, face: Face): string {
    const { x, y, width, height } = face.box;
    const side = Math.max(width, height) * 1.3;
    const canvas = createCanvas(THUMB, THUMB);
    const context = context2d(canvas);
    context.drawImage(photo.full, x + width / 2 - side / 2, y + height / 2 - side / 2, side, side, 0, 0, THUMB, THUMB);
    return canvas.toDataURL('image/jpeg', 0.85);
}

/** The main photo with every chosen part copied in. `useFull` works on the full-size pictures. */
function compose(main: Photo, faces: Face[], shots: Shot[], choices: (Choice | null)[], useFull: boolean): ImageData {
    const base = useFull ? fullPixels(main) : main.preview;
    const pixels = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
    choices.forEach((choice, index) => {
        if (!choice) return;
        const shot = shots[choice.shot];
        const donor = shot?.faces[choice.face];
        if (!donor) return;
        swapPart(pixels, {
            target: scalePoints(faces[index], useFull ? 1 : main.scale),
            donor: scalePoints(donor, useFull ? 1 : shot.photo.scale),
            donorPixels: useFull ? fullPixels(shot.photo) : shot.photo.preview,
            part: choice.part,
        });
    });
    return pixels;
}

/** A face picture made on this page as a data URL, which next/image cannot optimise. */
function FaceImage({ src, className }: { src: string; className: string }) {
    // eslint-disable-next-line @next/next/no-img-element -- a data URL made on this page
    return <img src={src} alt="" className={className} />;
}

function Thumb({
    src,
    label,
    note,
    active,
    onClick,
}: {
    src: string;
    label: string;
    /** A short word under the picture, such as why it is suggested. */
    note?: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={active}
            aria-label={note ? `${label}, ${note.toLowerCase()}` : label}
            title={label}
            onClick={onClick}
            className="group flex w-20 shrink-0 flex-col items-center gap-1 rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
        >
            <span
                className={cn(
                    'block size-20 overflow-hidden rounded-lg border-2 transition-colors',
                    active ? 'border-primary' : 'border-transparent group-hover:border-primary-600/50',
                )}
            >
                <FaceImage src={src} className="size-full object-cover" />
            </span>
            {note && <span className="text-center text-[11px] leading-tight text-gray-700">{note}</span>}
        </button>
    );
}

/** The word shown under a variant: what sets it apart. */
function variantNote({ closed, facingCamera }: { closed: boolean; facingCamera: boolean }): string | undefined {
    if (closed) return 'Eyes closed';
    if (facingCamera) return 'Looking at the camera';
    return 'Looking away';
}

export function FixClosedEyes() {
    const [main, setMain] = useState<Photo | null>(null);
    const [shots, setShots] = useState<Shot[]>([]);
    /** What the person picked for each face; a face with no entry follows the suggestion. */
    const [picked, setPicked] = useState<Record<number, Choice | null>>({});
    const [format, setFormat] = useState<OutputFormat>('image/jpeg');
    const [saving, setSaving] = useState(false);
    const [addingShot, setAddingShot] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const previewRef = useRef<HTMLCanvasElement>(null);
    const ready = useDownloaded(FACE_MESH_DOWNLOAD);
    const { search } = useFaces(main?.full ?? null);
    const faces = useMemo(() => (search.state === 'found' ? search.faces : []), [search]);

    const choices = useMemo(
        () =>
            main ? faces.map((face, index) => (index in picked ? picked[index] : suggestion(face, main, shots))) : [],
        [main, faces, shots, picked],
    );
    const mainThumbs = useMemo(() => (main ? faces.map((face) => faceThumb(main, face)) : []), [main, faces]);
    const shotThumbs = useMemo(
        () => shots.map(({ photo, faces: shotFaces }) => shotFaces.map((face) => faceThumb(photo, face))),
        [shots],
    );

    useEffect(() => {
        if (!main) return;
        return () => URL.revokeObjectURL(main.url);
    }, [main]);

    useEffect(() => {
        const canvas = previewRef.current;
        if (!main || !canvas) return;
        drawPixels(canvas, compose(main, faces, shots, choices, false));
    }, [main, faces, shots, choices]);

    const openMain = useCallback((files: File[]) => {
        const file = files.find(isImage);
        if (!file) {
            toast.error('Choose an image: PNG, JPEG, WebP, AVIF, GIF or BMP.');
            return;
        }
        setError(null);
        setPicked({});
        openPhoto(file).then(setMain, (problem: unknown) => setError(errorText(problem)));
    }, []);

    const addShots = useCallback(async (files: File[]) => {
        const images = files.filter(isImage);
        if (images.length === 0) return;
        setAddingShot(true);
        try {
            for (const file of images) {
                const photo = await openPhoto(file);
                const found = await findFaces(photo.full);
                URL.revokeObjectURL(photo.url);
                if (found.length === 0) toast.error(`No face was found in ${file.name}.`);
                else setShots((current) => [...current, { photo, faces: found }].slice(0, MAX_SHOTS));
            }
        } catch (problem) {
            toast.error(errorText(problem));
        } finally {
            setAddingShot(false);
        }
    }, []);

    const dragging = useWindowDrop(main ? (files) => void addShots(files) : openMain, true);
    const mainDrop = useDropzone({
        onDrop: (files, rejected) => openMain([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        accept: { 'image/*': [] },
    });
    const shotDrop = useDropzone({
        onDrop: (files) => void addShots(files),
        noDrag: true,
        multiple: true,
        accept: { 'image/*': [] },
        disabled: !ready || addingShot,
    });

    const removeShot = (index: number) => {
        setShots((current) => current.filter((_, at) => at !== index));
        // Picks point at shots by position, so they no longer hold.
        setPicked({});
    };

    const choose = (faceIndex: number, choice: Choice | null) =>
        setPicked((current) => ({ ...current, [faceIndex]: choice }));

    const download = async () => {
        if (!main) return;
        setSaving(true);
        try {
            const result = compose(main, faces, shots, choices, true);
            const out = createCanvas(result.width, result.height);
            drawPixels(out, result);
            const file = await exportCanvas(out, main.name, 'fixed', format, 0.92);
            save(file.blob, file.name);
        } catch (problem) {
            toast.error(errorText(problem));
        } finally {
            setSaving(false);
        }
    };

    const closedCount = faces.filter((face) => eyesClosed(face.points)).length;
    const changes = choices.filter(Boolean).length;

    return (
        <div className="w-full space-y-6">
            <section className="space-y-4" aria-label="Main photo">
                {main && <StepHeading step={1}>The photo to fix</StepHeading>}
                <div
                    {...mainDrop.getRootProps({ 'aria-label': 'Choose the photo to fix' })}
                    className={cn(
                        'dropzone flex cursor-pointer flex-col items-center justify-center gap-2 text-center',
                        main ? 'p-4' : 'px-6 py-14 sm:py-20',
                        dragging && !main && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...mainDrop.getInputProps()} />
                    {!main && <UploadSimple className="size-8 text-brand" weight="bold" aria-hidden />}
                    <p className="text-base font-medium text-ink">
                        {main
                            ? 'Choose another photo to fix'
                            : 'Drop the photo where someone blinked, or click to choose'}
                    </p>
                    {!main && (
                        <p className="text-sm text-gray-600">
                            Then add another shot of the same people. Nothing leaves this device
                        </p>
                    )}
                </div>
                {!main && <DriveLinkImport onFile={(file) => openMain([file])} />}
                {!ready && (
                    <div className="panel p-4">
                        <DownloadRows ids={[FACE_MESH_DOWNLOAD]} />
                    </div>
                )}
                {error && (
                    <p role="alert" className="text-sm text-red-700">
                        {error}
                    </p>
                )}
            </section>

            {main && (
                <section className="panel min-w-0 space-y-4 p-4 sm:p-6" aria-label="Other shots">
                    <StepHeading step={2}>Other shots of the same people</StepHeading>
                    <p className="text-sm text-gray-700">
                        Add a burst shot or a photo taken a moment before or after. Any photo of the same person works;
                        the face is lined up on its points. Add several to get more eyes to choose from: the ones
                        looking straight at the camera are picked first.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        {shots.map(({ photo }, index) => (
                            <div key={photo.url} className="relative">
                                <canvas
                                    ref={(canvas) => {
                                        if (!canvas || canvas.width === photo.preview.width) return;
                                        drawPixels(canvas, photo.preview);
                                    }}
                                    aria-label={`Shot ${index + 1}`}
                                    className="h-20 w-auto rounded-lg"
                                />
                                <button
                                    type="button"
                                    onClick={() => removeShot(index)}
                                    aria-label={`Remove shot ${index + 1}`}
                                    className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink text-white"
                                >
                                    <X className="size-3.5" weight="bold" aria-hidden />
                                </button>
                            </div>
                        ))}
                        {shots.length < MAX_SHOTS && (
                            <div
                                {...shotDrop.getRootProps({ 'aria-label': 'Add another shot' })}
                                className={cn(
                                    'dropzone flex h-20 cursor-pointer items-center gap-2 px-4',
                                    (!ready || addingShot) && 'cursor-not-allowed opacity-60',
                                    dragging && main && 'border-primary bg-primary-50',
                                )}
                            >
                                <input {...shotDrop.getInputProps()} />
                                <Plus className="size-4" weight="bold" aria-hidden />
                                <span className="text-sm font-medium text-ink">
                                    {addingShot ? 'Finding faces…' : 'Add a shot'}
                                </span>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {main && (
                <section className="panel min-w-0 space-y-5 p-4 sm:p-6" aria-label="Fix and download">
                    <StepHeading step={3}>Fix and download</StepHeading>
                    <p className="text-sm text-gray-700" role="status">
                        {search.state === 'waiting' && 'Download the face points above to start.'}
                        {search.state === 'finding' && 'Finding faces…'}
                        {search.state === 'failed' && search.message}
                        {search.state === 'found' &&
                            (faces.length === 0
                                ? 'No face was found in this photo.'
                                : `${faces.length} ${faces.length === 1 ? 'face' : 'faces'} found, ${closedCount} with closed eyes.`)}
                    </p>
                    <CompareView
                        before={main.url}
                        after={<canvas ref={previewRef} className="block size-full" />}
                        width={main.full.width}
                        height={main.full.height}
                        zoom="fit"
                        beforeAlt="Before: the photo as taken"
                        afterAlt="After: the photo with the swapped parts"
                    />
                    {faces.length > 0 && shots.length === 0 && (
                        <p className="text-sm text-gray-700">
                            Add another shot above to pick open eyes or a smile from.
                        </p>
                    )}
                    {faces.length > 0 && shots.length > 0 && (
                        <ul className="space-y-4">
                            {faces.map((face, faceIndex) => {
                                const choice = choices[faceIndex];
                                return (
                                    <li key={faceIndex} className="space-y-2 border-t border-gray-200 pt-4">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <FaceImage
                                                src={mainThumbs[faceIndex]}
                                                className="size-16 rounded-lg object-cover"
                                            />
                                            <div>
                                                <p className="text-sm font-medium text-ink">Face {faceIndex + 1}</p>
                                                <p className="text-xs text-gray-600">
                                                    {eyesClosed(face.points) ? 'Eyes closed' : 'Eyes open'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2 overflow-x-auto pb-1">
                                            <button
                                                type="button"
                                                aria-pressed={!choice}
                                                onClick={() => choose(faceIndex, null)}
                                                className={cn(
                                                    'size-20 shrink-0 rounded-lg border-2 text-xs font-medium text-ink',
                                                    !choice
                                                        ? 'border-primary'
                                                        : 'border-gray-200 hover:border-primary-600/50',
                                                )}
                                            >
                                                Keep
                                            </button>
                                            {candidatesFor(face, main, shots).map(
                                                ({ shot, face: index, ...variant }) => (
                                                    <Thumb
                                                        key={`${shot}-${index}`}
                                                        src={shotThumbs[shot][index]}
                                                        label={`Face ${index + 1} of shot ${shot + 1}`}
                                                        note={variantNote(variant)}
                                                        active={choice?.shot === shot && choice.face === index}
                                                        onClick={() =>
                                                            choose(faceIndex, {
                                                                shot,
                                                                face: index,
                                                                part: choice?.part ?? 'eyes',
                                                            })
                                                        }
                                                    />
                                                ),
                                            )}
                                        </div>
                                        {choice && (
                                            <ChoiceField
                                                legend={`Part to take for face ${faceIndex + 1}`}
                                                name={`part-${faceIndex}`}
                                                options={PART_OPTIONS}
                                                value={choice.part}
                                                onChange={(part) => choose(faceIndex, { ...choice, part })}
                                            />
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    <ChoiceField
                        legend="Format"
                        name="fix-eyes-format"
                        options={FORMAT_OPTIONS}
                        value={format}
                        onChange={setFormat}
                    />
                    {format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                    <Button className="h-12 px-8" disabled={saving || changes === 0} onClick={() => void download()}>
                        <DownloadSimple weight="bold" aria-hidden />
                        {saving ? 'Saving' : 'Download'}
                    </Button>
                </section>
            )}
        </div>
    );
}
