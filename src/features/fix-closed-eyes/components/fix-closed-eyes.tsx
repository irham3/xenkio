'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { FixClosedEyesScene } from './fix-closed-eyes-scene';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { DownloadSimple, X } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choices } from '@/components/tools/spread';
import { CompareView } from '@/components/tools/compare-view';
import { DownloadRows } from '@/components/tools/download-rows';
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
import { hasLowMemory } from '../lib/open-eyes/memory';
import { openEyes, type OpenedFace } from '../lib/open-eyes/open-eyes';
import { OPEN_EYES_DOWNLOAD, OPENNESS_LABELS, type Openness } from '../lib/open-eyes/models';
import { eyesClosed, PART_LABELS, swapPart, type Part } from '../lib/swap';

const MAX_SHOTS = 6;
const THUMB = 96;
const PART_OPTIONS = Object.entries(PART_LABELS) as [Part, string][];
const OPENNESS_OPTIONS = Object.entries(OPENNESS_LABELS) as [Openness, string][];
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

/** A face whose eyes are being opened from the photo itself, or have been. */
type Opening =
    | { state: 'working'; openness: Openness }
    | { state: 'done'; openness: Openness; face: OpenedFace }
    | { state: 'failed'; openness: Openness; message: string };

/**
 * The main photo with every chosen part copied in, and the eyes opened where the photo alone was used.
 * `useFull` works on the full-size pictures.
 */
function compose(
    main: Photo,
    faces: Face[],
    shots: Shot[],
    choices: (Choice | null)[],
    opened: Record<number, OpenedFace>,
    useFull: boolean,
): ImageData {
    const base = useFull ? fullPixels(main) : main.preview;
    const pixels = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
    Object.entries(opened).forEach(([index, face]) => {
        swapPart(pixels, {
            target: scalePoints(faces[Number(index)], useFull ? 1 : main.scale),
            donor: face.points,
            donorPixels: face.pixels,
            part: 'eyes',
        });
    });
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
            {note && <span className="text-center text-[0.875rem] leading-tight text-gray-700">{note}</span>}
        </button>
    );
}

/** The word shown under a variant: what sets it apart. */
function variantNote({ closed, facingCamera }: { closed: boolean; facingCamera: boolean }): string | undefined {
    if (closed) return 'Eyes closed';
    if (facingCamera) return 'Looking at the camera';
    return 'Looking away';
}

// The device's memory does not change while the page is open.
const neverChanges = () => () => undefined;

export function FixClosedEyes() {
    const [main, setMain] = useState<Photo | null>(null);
    const [shots, setShots] = useState<Shot[]>([]);
    /** What the person picked for each face; a face with no entry follows the suggestion. */
    const [picked, setPicked] = useState<Record<number, Choice | null>>({});
    const [format, setFormat] = useState<OutputFormat>('image/jpeg');
    const [saving, setSaving] = useState(false);
    const [addingShot, setAddingShot] = useState(false);
    const [error, setError] = useState<string | null>(null);
    /** Faces whose eyes are opened from this photo alone, when there is no other shot. */
    const [openings, setOpenings] = useState<Record<number, Opening>>({});
    const [openness, setOpenness] = useState<Openness>('natural');
    const [openNote, setOpenNote] = useState<string | null>(null);
    const previewRef = useRef<HTMLCanvasElement>(null);
    const ready = useDownloaded(FACE_MESH_DOWNLOAD);
    const openReady = useDownloaded(OPEN_EYES_DOWNLOAD);
    const lowMemory = useSyncExternalStore(neverChanges, hasLowMemory, () => false);
    const { search } = useFaces(main?.full ?? null);
    const faces = useMemo(() => (search.state === 'found' ? search.faces : []), [search]);

    const choices = useMemo(
        () =>
            main ? faces.map((face, index) => (index in picked ? picked[index] : suggestion(face, main, shots))) : [],
        [main, faces, shots, picked],
    );
    const opened = useMemo(() => {
        const done: Record<number, OpenedFace> = {};
        if (shots.length > 0) return done;
        for (const [index, opening] of Object.entries(openings)) {
            if (opening.state === 'done') done[Number(index)] = opening.face;
        }
        return done;
    }, [openings, shots.length]);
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
        drawPixels(canvas, compose(main, faces, shots, choices, opened, false));
    }, [main, faces, shots, choices, opened]);

    const openMain = useCallback((files: File[]) => {
        const file = files.find(isImage);
        if (!file) {
            toast.error('Choose an image: PNG, JPEG, WebP, AVIF, GIF or BMP.');
            return;
        }
        setError(null);
        setPicked({});
        setOpenings({});
        setOpenNote(null);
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

    /** Opens one face's eyes from the photo alone; the openness is passed in so a new pick applies at once. */
    const startOpening = (faceIndex: number, level: Openness) => {
        if (!main) return;
        setOpenings((current) => ({ ...current, [faceIndex]: { state: 'working', openness: level } }));
        const keep = (opening: Opening) =>
            setOpenings((current) =>
                // A later pick or a new photo wins over this result.
                current[faceIndex]?.state === 'working' && current[faceIndex].openness === level
                    ? { ...current, [faceIndex]: opening }
                    : current,
            );
        openEyes(main.full, faces[faceIndex], `${main.url}#${faceIndex}`, level, setOpenNote).then(
            (face) => keep({ state: 'done', openness: level, face }),
            (problem: unknown) => keep({ state: 'failed', openness: level, message: errorText(problem) }),
        );
    };

    const toggleOpening = (faceIndex: number) => {
        if (openings[faceIndex] && openings[faceIndex].state !== 'failed') {
            setOpenings((current) =>
                Object.fromEntries(Object.entries(current).filter(([index]) => Number(index) !== faceIndex)),
            );
            return;
        }
        startOpening(faceIndex, openness);
    };

    const changeOpenness = (level: Openness) => {
        setOpenness(level);
        Object.keys(openings).forEach((index) => startOpening(Number(index), level));
    };

    const download = async () => {
        if (!main) return;
        setSaving(true);
        try {
            const result = compose(main, faces, shots, choices, opened, true);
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
    const changes = choices.filter(Boolean).length + Object.keys(opened).length;
    const opening = Object.values(openings).some(({ state }) => state === 'working');

    return (
        <div className="w-full space-y-6">
            {!main ? (
                <section className="space-y-4" aria-label="Main photo">
                    <StartSheet
                        dropzone={{ ...mainDrop, isDragActive: dragging }}
                        title="Drop the photo where someone blinked"
                        hint="Then add another shot of the same people. Nothing leaves this device"
                        action="Choose a photo"
                        scene={<FixClosedEyesScene />}
                        onFiles={openMain}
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
                    <section className="tool-stage min-w-0 space-y-4" aria-label="Main photo">
                        <p className="text-[0.9375rem] text-gray-700" role="status">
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
                        <AddFiles dropzone={mainDrop} label="Choose another photo to fix" />
                    </section>
                    <div className="tool-side min-w-0 space-y-6">
                        <section className="space-y-3" aria-label="Other shots">
                            <h2 className="text-xl font-semibold text-ink">Other shots of the same people</h2>
                            {!ready && <DownloadRows ids={[FACE_MESH_DOWNLOAD]} />}
                            {error && (
                                <p role="alert" className="text-[0.9375rem] text-error-600">
                                    {error}
                                </p>
                            )}
                            <p className="text-[0.9375rem] text-gray-700">
                                Add a burst shot or a photo taken a moment before or after. Any photo of the same person
                                works; the face is lined up on its points. Add several to get more eyes to choose from:
                                the ones looking straight at the camera are picked first.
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
                                    <AddFiles
                                        dropzone={{ ...shotDrop, isDragActive: dragging }}
                                        label={addingShot ? 'Finding faces' : 'Add a shot'}
                                        disabled={!ready || addingShot}
                                    />
                                )}
                            </div>
                        </section>
                        <section
                            className="space-y-5 border-t border-dashed border-gray-300 pt-5"
                            aria-label="Fix and download"
                        >
                            <h2 className="text-xl font-semibold text-ink">Fix and download</h2>
                            {faces.length > 0 && shots.length === 0 && (
                                <div className="space-y-4">
                                    <p className="text-[0.9375rem] text-gray-700">
                                        Add another shot above to pick open eyes or a smile from. No other shot? Open
                                        the eyes from this photo alone: a model draws them, so the eye colour is its
                                        guess. Check the result before you share it.
                                    </p>
                                    {!openReady && (
                                        <div className="panel p-4">
                                            <DownloadRows ids={[OPEN_EYES_DOWNLOAD]} />
                                        </div>
                                    )}
                                    {openReady && closedCount === 0 && (
                                        <p className="text-[0.9375rem] text-gray-700">No face here has closed eyes.</p>
                                    )}
                                    {openReady && closedCount > 0 && (
                                        <>
                                            {lowMemory && (
                                                <p className="text-warning-700">
                                                    This device has 4 GB of memory or less. Opening the eyes needs about
                                                    800 MB, so the browser may close the tab partway. If you have
                                                    another shot of the same person, add it above instead.
                                                </p>
                                            )}
                                            <ul className="flex flex-wrap gap-4" aria-label="Just this photo">
                                                {faces.map((face, faceIndex) => {
                                                    if (!eyesClosed(face.points)) return null;
                                                    const state = openings[faceIndex];
                                                    return (
                                                        <li key={faceIndex} className="flex items-center gap-3">
                                                            <FaceImage
                                                                src={mainThumbs[faceIndex]}
                                                                className="size-16 rounded-lg object-cover"
                                                            />
                                                            <div className="space-y-1">
                                                                <button
                                                                    type="button"
                                                                    className="btn-secondary"
                                                                    aria-pressed={Boolean(state)}
                                                                    onClick={() => toggleOpening(faceIndex)}
                                                                >
                                                                    {state?.state === 'done'
                                                                        ? 'Eyes opened'
                                                                        : state?.state === 'working'
                                                                          ? 'Cancel'
                                                                          : 'Open eyes'}
                                                                </button>
                                                                <p
                                                                    className="text-[0.9375rem] text-gray-600"
                                                                    role="status"
                                                                >
                                                                    {state?.state === 'working' && 'Opening the eyes…'}
                                                                    {state?.state === 'failed' && state.message}
                                                                    {!state && `Face ${faceIndex + 1}, just this photo`}
                                                                </p>
                                                            </div>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                            {Object.keys(openings).length > 0 && (
                                                <Choices
                                                    showLegend
                                                    legend="How open"
                                                    name="open-eyes-openness"
                                                    options={OPENNESS_OPTIONS.map(([value, label]) => ({
                                                        value,
                                                        label,
                                                    }))}
                                                    value={openness}
                                                    onChange={changeOpenness}
                                                />
                                            )}
                                            {openNote && <p className="text-[0.9375rem] text-gray-600">{openNote}</p>}
                                        </>
                                    )}
                                </div>
                            )}
                            {faces.length > 0 && shots.length > 0 && (
                                <ul className="space-y-4">
                                    {faces.map((face, faceIndex) => {
                                        const choice = choices[faceIndex];
                                        return (
                                            <li
                                                key={faceIndex}
                                                className="space-y-2 border-t border-dashed border-gray-300 pt-4"
                                            >
                                                <div className="flex flex-wrap items-center gap-3">
                                                    <FaceImage
                                                        src={mainThumbs[faceIndex]}
                                                        className="size-16 rounded-lg object-cover"
                                                    />
                                                    <div>
                                                        <p className="text-[0.9375rem] font-medium text-ink">
                                                            Face {faceIndex + 1}
                                                        </p>
                                                        <p className="text-[0.9375rem] text-gray-600">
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
                                                            'size-20 shrink-0 rounded-lg border-2 font-medium text-ink',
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
                                                    <Choices
                                                        showLegend
                                                        legend={`Part to take for face ${faceIndex + 1}`}
                                                        name={`part-${faceIndex}`}
                                                        options={PART_OPTIONS.map(([value, label]) => ({
                                                            value,
                                                            label,
                                                        }))}
                                                        value={choice.part}
                                                        onChange={(part) => choose(faceIndex, { ...choice, part })}
                                                    />
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                            <Choices
                                showLegend
                                legend="Format"
                                name="fix-eyes-format"
                                options={FORMAT_OPTIONS.map(([value, label]) => ({ value, label }))}
                                value={format}
                                onChange={setFormat}
                            />
                            {format === 'image/jpeg' && <DownloadRows ids={['mozjpeg']} compact />}
                            <button
                                type="button"
                                className="btn-primary"
                                disabled={saving || opening || changes === 0}
                                onClick={() => void download()}
                            >
                                <DownloadSimple weight="bold" aria-hidden />
                                {saving ? 'Saving' : 'Download'}
                            </button>
                        </section>
                    </div>
                </div>
            )}
        </div>
    );
}
