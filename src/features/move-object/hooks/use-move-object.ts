'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { refine, type Point } from '@/features/click-to-cut/lib/mask';
import { CUT_MODELS, type CutModelId } from '@/features/click-to-cut/lib/models';
import type { SamRequest, SamResponse } from '@/features/click-to-cut/lib/sam.worker';
import { createFillClient } from '@/features/extend-photo/lib/fill-client';
import { guideScale, workScale } from '@/features/extend-photo/lib/plan';
import type { WorkCanvas } from '@/features/extend-photo/types';
import type { EraseModelId } from '@/features/object-eraser/types';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { assertDownloaded } from '@/lib/downloads';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { boundsOf, clearHole, contextAround, type Rect } from '../lib/hole';

/** The selection model looks at 1024 px, so the photo it sees is reduced to this; the result keeps full size. */
const VIEW_SIDE = 2048;
/** The model draws the filled area at about this many pixels on the long side of the region around it. */
const FILL_SIDE = 1024;
/** How far, in view pixels, the hole reaches past the object's edge, so no outline of it is left behind. */
const HOLE_GROW = 6;

export interface Photo {
    name: string;
    /** The photo at full size. */
    full: HTMLCanvasElement;
    /** The photo at most VIEW_SIDE wide or tall, for the selection model and the editor. */
    view: HTMLCanvasElement;
    /** View pixels per full pixel. */
    scale: number;
}

/** Where the object goes, in full pixels from where it was, and how large, as a share of its size. */
export interface Placement {
    dx: number;
    dy: number;
    size: number;
    /** Leave the original in place and add a copy. */
    keep: boolean;
}

export const START: Placement = { dx: 0, dy: 0, size: 1, keep: false };

export interface Result {
    canvas: HTMLCanvasElement;
    beforeUrl: string;
    afterUrl: string;
}

export interface Activity {
    download?: { loaded: number; total: number };
    done: number;
}

const toUrl = (canvas: HTMLCanvasElement) =>
    new Promise<string>((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error(TOO_LARGE)))),
    );

async function readPhoto(file: File): Promise<Photo> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    try {
        const full = createCanvas(bitmap.width, bitmap.height);
        context2d(full).drawImage(bitmap, 0, 0);
        const scale = Math.min(1, VIEW_SIDE / Math.max(bitmap.width, bitmap.height));
        const view = createCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
        const context = context2d(view);
        context.imageSmoothingQuality = 'high';
        context.drawImage(full, 0, 0, view.width, view.height);
        return { name: file.name, full, view, scale };
    } finally {
        bitmap.close();
    }
}

/** A one-channel mask as a canvas whose alpha is the mask, so it can be scaled and used for compositing. */
function maskCanvas(mask: Uint8Array, width: number, height: number) {
    const canvas = createCanvas(width, height);
    const pixels = new ImageData(width, height);
    mask.forEach((value, i) => (pixels.data[i * 4 + 3] = value));
    context2d(canvas).putImageData(pixels, 0, 0);
    return canvas;
}

/** `source` cut out by `alpha`, both drawn to `width` × `height`. */
function cutOut(source: CanvasImageSource, alpha: HTMLCanvasElement, width: number, height: number) {
    const canvas = createCanvas(width, height);
    const context = context2d(canvas);
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, width, height);
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(alpha, 0, 0, width, height);
    return canvas;
}

/** The region around the hole, at `scale`, with the hole marked unknown and painted over. */
function workCanvas(photo: HTMLCanvasElement, hole: HTMLCanvasElement, region: Rect, scale: number): WorkCanvas {
    const width = Math.max(1, Math.round((region.right - region.x) * scale));
    const height = Math.max(1, Math.round((region.bottom - region.y) * scale));
    const draw = (source: CanvasImageSource) => {
        const canvas = createCanvas(width, height);
        const context = context2d(canvas);
        context.imageSmoothingQuality = 'high';
        context.drawImage(
            source,
            region.x,
            region.y,
            region.right - region.x,
            region.bottom - region.y,
            0,
            0,
            width,
            height,
        );
        return context.getImageData(0, 0, width, height).data;
    };
    const pixels = draw(photo);
    const marks = draw(hole);
    const known = new Uint8Array(width * height);
    known.forEach((_, i) => (known[i] = marks[i * 4 + 3] < 8 ? 1 : 0));
    clearHole(pixels, known);
    return { width, height, pixels: pixels.buffer, known: known.buffer };
}

export function useMoveObject() {
    const [photo, setPhoto] = useState<Photo | null>(null);
    const [cutModel, setCutModel] = useState<CutModelId>('light');
    const [fillModel, setFillModel] = useState<EraseModelId>('best');
    const [encoded, setEncoded] = useState(false);
    const [points, setPoints] = useState<Point[]>([]);
    const [mask, setMask] = useState<Uint8Array | null>(null);
    const [placement, setPlacement] = useState<Placement>(START);
    const [thinking, setThinking] = useState('');
    const [activity, setActivity] = useState<Activity | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const cutReady = useDownloaded(CUT_MODELS[cutModel].downloadId);
    const fillReady = useDownloaded(`erase-${fillModel}`);
    const sam = useRef<Worker | null>(null);
    const latest = useRef(0);
    const abortRef = useRef<(() => void) | null>(null);
    const [client] = useState(createFillClient);

    useEffect(() => client.stop, [client]);
    useEffect(() => () => sam.current?.terminate(), []);
    useEffect(
        () => () => {
            if (result) {
                URL.revokeObjectURL(result.beforeUrl);
                URL.revokeObjectURL(result.afterUrl);
            }
        },
        [result],
    );

    /** The object's soft-edged alpha, and its bounds, both in view pixels. */
    const object = useMemo(() => {
        if (!mask || !photo) return null;
        const { width, height } = photo.view;
        const alpha = refine(mask, width, height, 1, 1);
        const bounds = boundsOf(alpha, width, height);
        if (!bounds) return null;
        return {
            alpha: maskCanvas(alpha, width, height),
            bounds,
            cut: cutOut(photo.view, maskCanvas(alpha, width, height), width, height),
        };
    }, [mask, photo]);

    /** Where the object came from, grown and softened, in view pixels. */
    const hole = useMemo(() => {
        if (!mask || !photo) return null;
        const { width, height } = photo.view;
        return maskCanvas(refine(mask, width, height, HOLE_GROW, 2), width, height);
    }, [mask, photo]);

    const send = useCallback((request: SamRequest, transfer: Transferable[] = []) => {
        if (!sam.current) {
            sam.current = new Worker(new URL('../../click-to-cut/lib/sam.worker.ts', import.meta.url), {
                type: 'module',
            });
            sam.current.onerror = () => {
                sam.current?.terminate();
                sam.current = null;
                setError('The selection model stopped. Reload the page, or try the light model.');
                setThinking('');
            };
            sam.current.onmessage = ({ data }: MessageEvent<SamResponse>) => {
                if (data.id !== latest.current) return;
                setThinking('');
                if (data.type === 'error') setError(`The photo could not be processed: ${data.error}`);
                else if (data.type === 'encoded') setEncoded(true);
                else setMask(data.mask);
            };
        }
        sam.current.postMessage(request, transfer);
    }, []);

    // The slow look at the photo happens once per photo and model
    useEffect(() => {
        if (!photo || !cutReady) return;
        let stale = false;
        void detectDevice().then(({ f16 }) => {
            if (stale) return;
            const { width, height } = photo.view;
            const image = context2d(photo.view).getImageData(0, 0, width, height);
            setEncoded(false);
            setError('');
            setThinking('Looking at the photo');
            send({ id: ++latest.current, type: 'encode', model: cutModel, device: f16 ? 'webgpu' : 'wasm', image }, [
                image.data.buffer,
            ]);
        });
        return () => {
            stale = true;
        };
    }, [photo, cutModel, cutReady, send]);

    const select = (next: Point[]) => {
        setPoints(next);
        setPlacement(START);
        if (!next.some((point) => point.keep)) {
            latest.current++;
            setMask(null);
            setThinking('');
            return;
        }
        setError('');
        setThinking('Finding the object');
        send({ id: ++latest.current, type: 'decode', points: next, box: null });
    };

    const adopt = (next: Photo) => {
        latest.current++;
        setPhoto(next);
        setPoints([]);
        setMask(null);
        setEncoded(false);
        setPlacement(START);
        setResult(null);
        setSaved(false);
    };

    const load = async (file: File) => {
        abortRef.current?.();
        setError('');
        try {
            adopt(await readPhoto(file));
        } catch (problem) {
            setError(
                isMemoryError(problem)
                    ? TOO_LARGE
                    : problem instanceof Error
                      ? problem.message
                      : 'This image could not be opened.',
            );
        }
    };

    const chooseCutModel = (id: CutModelId) => {
        latest.current++;
        setPoints([]);
        setMask(null);
        setEncoded(false);
        setCutModel(id);
    };

    /** Fills where the object was, at full size, and returns the photo with the hole filled. */
    const fillHole = async (full: HTMLCanvasElement, holeView: HTMLCanvasElement, signal: AbortSignal) => {
        const { width, height } = full;
        const holeFull = createCanvas(width, height);
        context2d(holeFull).drawImage(holeView, 0, 0, width, height);
        const marks = context2d(holeFull).getImageData(0, 0, width, height).data;
        const binary = new Uint8Array(width * height);
        binary.forEach((_, i) => (binary[i] = marks[i * 4 + 3] >= 8 ? 1 : 0));
        const bounds = boundsOf(binary, width, height);
        const output = createCanvas(width, height);
        context2d(output).drawImage(full, 0, 0);
        if (!bounds) return output;
        const region = contextAround(bounds, width, height);
        const regionWidth = region.right - region.x;
        const regionHeight = region.bottom - region.y;
        const fineScale = workScale(
            regionWidth,
            regionHeight,
            Math.min(FILL_SIDE, Math.max(regionWidth, regionHeight)),
        );
        const fine = workCanvas(full, holeFull, region, fineScale);
        const coarse = workCanvas(full, holeFull, region, guideScale(regionWidth, regionHeight));
        const answer = await client.run({ type: 'extend', model: fillModel, fine, coarse }, signal, {
            download: (loaded, total) => setActivity((a) => a && { ...a, download: { loaded, total } }),
            progress: (done) => setActivity({ done }),
        });
        const filled = createCanvas(fine.width, fine.height);
        context2d(filled).putImageData(new ImageData(new Uint8ClampedArray(answer), fine.width, fine.height), 0, 0);
        const patch = createCanvas(regionWidth, regionHeight);
        const context = context2d(patch);
        context.imageSmoothingQuality = 'high';
        context.drawImage(filled, 0, 0, regionWidth, regionHeight);
        context.globalCompositeOperation = 'destination-in';
        context.drawImage(holeFull, region.x, region.y, regionWidth, regionHeight, 0, 0, regionWidth, regionHeight);
        context2d(output).drawImage(patch, region.x, region.y);
        return output;
    };

    const apply = async () => {
        if (!photo || !object || !hole || activity) return;
        const controller = new AbortController();
        abortRef.current = () => controller.abort();
        setError('');
        setActivity({ done: 0 });
        try {
            const { full, scale } = photo;
            if (!placement.keep) {
                await assertDownloaded(`erase-${fillModel}`);
                await whenCachingReady();
            }
            const base = placement.keep ? full : await fillHole(full, hole, controller.signal);
            const output = createCanvas(full.width, full.height);
            const context = context2d(output);
            context.drawImage(base, 0, 0);
            const piece = cutOut(full, object.alpha, full.width, full.height);
            const { x, y, right, bottom } = object.bounds;
            const from = { x: x / scale, y: y / scale, width: (right - x) / scale, height: (bottom - y) / scale };
            const width = from.width * placement.size;
            const height = from.height * placement.size;
            const centre = { x: from.x + from.width / 2 + placement.dx, y: from.y + from.height / 2 + placement.dy };
            context.imageSmoothingQuality = 'high';
            context.drawImage(
                piece,
                from.x,
                from.y,
                from.width,
                from.height,
                centre.x - width / 2,
                centre.y - height / 2,
                width,
                height,
            );
            setResult({ canvas: output, beforeUrl: await toUrl(full), afterUrl: await toUrl(output) });
            setSaved(false);
        } catch (problem) {
            if (!controller.signal.aborted) {
                setError(
                    isMemoryError(problem)
                        ? TOO_LARGE
                        : problem instanceof Error
                          ? problem.message
                          : 'Moving failed. Try again.',
                );
            }
        } finally {
            abortRef.current = null;
            setActivity(null);
        }
    };

    /** Keeps working on the finished photo, to move another object. */
    const continueFromResult = () => {
        if (!result || !photo) return;
        const { canvas } = result;
        const view = createCanvas(photo.view.width, photo.view.height);
        const context = context2d(view);
        context.imageSmoothingQuality = 'high';
        context.drawImage(canvas, 0, 0, view.width, view.height);
        adopt({ name: photo.name, full: canvas, view, scale: photo.scale });
    };

    const exportImage = (format: OutputFormat, quality: number) => {
        if (!result || !photo) throw new Error('Move an object first.');
        return exportCanvas(result.canvas, photo.name, 'moved', format, quality);
    };

    return {
        photo,
        load,
        cutModel,
        chooseCutModel,
        cutReady,
        encoded,
        points,
        select,
        object,
        hole,
        placement,
        setPlacement,
        fillModel,
        setFillModel,
        fillReady,
        thinking,
        activity,
        cancel: () => abortRef.current?.(),
        apply,
        result,
        clearResult: () => setResult(null),
        continueFromResult,
        exportImage,
        saved,
        markSaved: () => setSaved(true),
        unsaved: Boolean(result) && !saved,
        error,
    };
}
