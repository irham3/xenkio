'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { DETAILS, DIFFUSION, EXTEND_MODELS, FILL_MODEL, MAX_OUTPUT_PIXELS } from '../constants';
import type { Detail, ExtendModel, Sides, WorkCanvas } from '../types';
import { createDiffusionClient, createFillClient } from '../lib/fill-client';
import { diffusionFrame } from '../lib/diffusion';
import { drawnSides, guideScale, hasBackdrop, outputSize, stretchEdges, workScale } from '../lib/plan';

export interface Source {
    name: string;
    width: number;
    height: number;
    canvas: HTMLCanvasElement;
    /** A preview of the picture for the frame editor. */
    url: string;
}

export interface Result {
    canvas: HTMLCanvasElement;
    /** The picture in its new frame with the new area empty, and the finished one, for the comparison. */
    beforeUrl: string;
    afterUrl: string;
}

export interface Activity {
    download?: { loaded: number; total: number };
    /** Share of the new area drawn, 0 to 1. */
    done: number;
}

const toUrl = (canvas: HTMLCanvasElement) =>
    new Promise<string>((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error(TOO_LARGE)))),
    );

async function canvasFromFile(file: File) {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    try {
        const canvas = createCanvas(bitmap.width, bitmap.height);
        context2d(canvas).drawImage(bitmap, 0, 0);
        return canvas;
    } finally {
        bitmap.close();
    }
}

/** A copy of `source` whose edges fade to transparent over `feather(side)` pixels on the sides it names. */
function featheredCopy(source: HTMLCanvasElement, feather: (side: keyof Sides) => number) {
    const copy = createCanvas(source.width, source.height);
    const layer = context2d(copy);
    layer.drawImage(source, 0, 0);
    layer.globalCompositeOperation = 'destination-in';
    const { width, height } = source;
    const fades: [keyof Sides, number, number, number, number][] = [
        ['left', 0, 0, 1, 0],
        ['right', width, 0, -1, 0],
        ['top', 0, 0, 0, 1],
        ['bottom', 0, height, 0, -1],
    ];
    for (const [side, x0, y0, dx, dy] of fades) {
        const size = feather(side);
        if (size <= 0) continue;
        const gradient = layer.createLinearGradient(x0, y0, x0 + dx * size, y0 + dy * size);
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, 'rgba(0,0,0,1)');
        layer.fillStyle = gradient;
        layer.fillRect(0, 0, width, height);
    }
    return copy;
}

/**
 * Lays the picture over the upscaled new area with a soft edge on each side that grew. Inside that edge the
 * work canvas holds the picture itself, only softer, so the sharpness eases off instead of stopping at a line.
 */
function compose(
    source: HTMLCanvasElement,
    work: HTMLCanvasElement,
    sides: Sides,
    scale: number,
    feather = Math.min(48, Math.max(3, Math.round(6 / scale))),
) {
    const { width, height } = outputSize(source.width, source.height, sides);
    const output = createCanvas(width, height);
    const context = context2d(output);
    context.imageSmoothingQuality = 'high';
    context.drawImage(work, 0, 0, width, height);
    context.drawImage(
        featheredCopy(source, (side) => (sides[side] ? feather : 0)),
        sides.left,
        sides.top,
    );
    return output;
}

/** How small the background is drawn before it is enlarged again: the enlarging is what blurs it. */
const BACKDROP_SHRINK = 24;

/**
 * Puts the drawn picture in the full frame over a soft background: the same picture stretched to cover the
 * frame and blurred by shrinking and enlarging it, which every browser does well. The outer part of the drawn
 * area, where the model is least sure, fades into that background.
 */
function backdrop(drawn: HTMLCanvasElement, width: number, height: number, sides: Sides, inner: Sides) {
    const output = createCanvas(width, height);
    const context = context2d(output);
    context.imageSmoothingQuality = 'high';
    const cover = Math.max(width / drawn.width, height / drawn.height);
    const coverWidth = drawn.width * cover;
    const coverHeight = drawn.height * cover;
    const tiny = createCanvas(
        Math.max(4, Math.round(width / BACKDROP_SHRINK)),
        Math.max(4, Math.round(height / BACKDROP_SHRINK)),
    );
    const tinyContext = context2d(tiny);
    tinyContext.imageSmoothingQuality = 'high';
    const shrink = tiny.width / width;
    tinyContext.drawImage(
        drawn,
        ((width - coverWidth) / 2) * shrink,
        ((height - coverHeight) / 2) * shrink,
        coverWidth * shrink,
        coverHeight * shrink,
    );
    const middle = createCanvas(Math.round(width / 4), Math.round(height / 4));
    const middleContext = context2d(middle);
    middleContext.imageSmoothingQuality = 'high';
    middleContext.drawImage(tiny, 0, 0, middle.width, middle.height);
    context.drawImage(middle, 0, 0, width, height);
    const band = (side: keyof Sides) => (sides[side] > inner[side] ? Math.max(8, Math.round(inner[side] * 0.6)) : 0);
    context.drawImage(featheredCopy(drawn, band), sides.left - inner.left, sides.top - inner.top);
    return output;
}

/**
 * The picture placed in its new frame at `scale` (or sized to `frame`), with the empty part started from the
 * nearest edge colours.
 * The outermost row of the picture is blended with the empty canvas when scaled, so it counts as new.
 */
function workCanvas(source: HTMLCanvasElement, sides: Sides, scale: number, frame?: { width: number; height: number }) {
    const size = outputSize(source.width, source.height, sides);
    const { width, height } = frame ?? {
        width: Math.round(size.width * scale),
        height: Math.round(size.height * scale),
    };
    // The frame may be a few pixels off `scale` on one axis (Best needs multiples of 64): each axis is scaled to fit.
    const sx = width / size.width;
    const sy = height / size.height;
    const box = {
        x: Math.round(sides.left * sx),
        y: Math.round(sides.top * sy),
        right: Math.round((sides.left + source.width) * sx),
        bottom: Math.round((sides.top + source.height) * sy),
    };
    const canvas = createCanvas(width, height);
    const context = context2d(canvas);
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, box.x, box.y, box.right - box.x, box.bottom - box.y);
    const known = new Uint8Array(width * height);
    const inset = (side: keyof Sides) => (sides[side] ? 1 : 0);
    for (let y = box.y + inset('top'); y < box.bottom - inset('bottom'); y++) {
        known.fill(1, y * width + box.x + inset('left'), y * width + box.right - inset('right'));
    }
    const { data } = context.getImageData(0, 0, width, height);
    stretchEdges(data, width, height, box);
    return { canvas, work: { width, height, pixels: data.buffer, known: known.buffer } satisfies WorkCanvas };
}

export function useExtendPhoto() {
    const [source, setSource] = useState<Source | null>(null);
    const [model, setModel] = useState<ExtendModel>('quick');
    const [detail, setDetail] = useState<Detail>('standard');
    const [activity, setActivity] = useState<Activity | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const { downloadId } = EXTEND_MODELS[model];
    const modelReady = useDownloaded(downloadId);
    const [client] = useState(createFillClient);
    const [diffusion] = useState(createDiffusionClient);
    const abortRef = useRef<(() => void) | null>(null);

    const sourceUrl = source?.url;
    useEffect(
        () => () => {
            if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        },
        [sourceUrl],
    );
    useEffect(
        () => () => {
            if (result) {
                URL.revokeObjectURL(result.beforeUrl);
                URL.revokeObjectURL(result.afterUrl);
            }
        },
        [result],
    );

    useEffect(() => client.stop, [client]);
    useEffect(() => diffusion.stop, [diffusion]);
    const cancel = useCallback(() => abortRef.current?.(), []);

    const adopt = useCallback(async (canvas: HTMLCanvasElement, name: string) => {
        const url = await toUrl(canvas);
        setSource({ name, width: canvas.width, height: canvas.height, canvas, url });
        setResult(null);
        setSaved(false);
    }, []);

    const load = useCallback(
        async (file: File) => {
            cancel();
            setError('');
            try {
                await adopt(await canvasFromFile(file), file.name);
            } catch (problem) {
                setError(
                    isMemoryError(problem)
                        ? TOO_LARGE
                        : problem instanceof Error
                          ? problem.message
                          : 'This image could not be opened.',
                );
            }
        },
        [cancel, adopt],
    );

    /** Starts again from the finished picture, to grow it further. */
    const continueFromResult = () => {
        if (result && source) void adopt(result.canvas, source.name);
    };

    const extend = async (sides: Sides) => {
        if (!source || activity) return;
        const size = outputSize(source.width, source.height, sides);
        if (size.width === source.width && size.height === source.height) return;
        if (size.width * size.height > MAX_OUTPUT_PIXELS) {
            setError('The new picture would be too large. Choose a smaller frame, or shrink the picture first.');
            return;
        }
        const controller = new AbortController();
        abortRef.current = () => controller.abort();
        setError('');
        setActivity({ done: 0 });
        const events = {
            download: (loaded: number, total: number) => setActivity((a) => a && { ...a, download: { loaded, total } }),
            progress: (done: number) => setActivity({ done }),
        };
        try {
            await assertDownloaded(downloadId);
            await whenCachingReady();
            let picture: HTMLCanvasElement;
            if (model === 'best') {
                const frame = diffusionFrame(size.width, size.height, DIFFUSION.longSide);
                const work = workCanvas(source.canvas, sides, frame.width / size.width, frame);
                const seed = crypto.getRandomValues(new Uint32Array(1))[0];
                const answer = await diffusion.run(
                    { type: 'diffuse', frame: work.work, seed },
                    controller.signal,
                    events,
                );
                context2d(work.canvas).putImageData(
                    new ImageData(new Uint8ClampedArray(answer), frame.width, frame.height),
                    0,
                    0,
                );
                // Best redraws the picture's own edge convincingly, so a wide blend hides where its softer,
                // enlarged pixels meet the sharp original.
                const feather = Math.min(96, Math.max(8, Math.round(Math.min(source.width, source.height) / 12)));
                picture = compose(source.canvas, work.canvas, sides, frame.width / size.width, feather);
            } else {
                const drawn = drawnSides(source.width, source.height, sides);
                const next = outputSize(source.width, source.height, drawn);
                const scale = workScale(next.width, next.height, DETAILS[detail].longSide);
                const fine = workCanvas(source.canvas, drawn, scale);
                const coarse = workCanvas(source.canvas, drawn, guideScale(next.width, next.height));
                const answer = await client.run(
                    { type: 'extend', model: FILL_MODEL, fine: fine.work, coarse: coarse.work },
                    controller.signal,
                    events,
                );
                const { width, height } = fine.work;
                context2d(fine.canvas).putImageData(new ImageData(new Uint8ClampedArray(answer), width, height), 0, 0);
                const extended = compose(source.canvas, fine.canvas, drawn, scale);
                picture = hasBackdrop(sides, drawn)
                    ? backdrop(extended, size.width, size.height, sides, drawn)
                    : extended;
            }
            const before = createCanvas(size.width, size.height);
            context2d(before).drawImage(source.canvas, sides.left, sides.top);
            setResult({ canvas: picture, beforeUrl: await toUrl(before), afterUrl: await toUrl(picture) });
            setSaved(false);
        } catch (problem) {
            if (!controller.signal.aborted) {
                setError(
                    isMemoryError(problem)
                        ? TOO_LARGE
                        : problem instanceof Error
                          ? problem.message
                          : 'Extending failed. Try again.',
                );
            }
        } finally {
            abortRef.current = null;
            setActivity(null);
        }
    };

    const exportImage = (format: OutputFormat, quality: number) => {
        if (!result || !source) throw new Error('Extend a picture first.');
        return exportCanvas(result.canvas, source.name, 'extended', format, quality);
    };

    return {
        source,
        load,
        model,
        setModel,
        detail,
        setDetail,
        modelReady,
        activity,
        cancel,
        extend,
        result,
        continueFromResult,
        error,
        unsaved: Boolean(result) && !saved,
        markSaved: () => setSaved(true),
        exportImage,
    };
}
