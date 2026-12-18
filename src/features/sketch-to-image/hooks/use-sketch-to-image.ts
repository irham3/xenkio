'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { createWorkerClient } from '@/features/extend-photo/lib/fill-client';
import { FOLLOWS, SKETCH_DOWNLOAD_ID, STYLES } from '../constants';
import { detailFrame, emptyPaper, stylePrompt } from '../lib/img2img';
import type { FollowId, SketchRequest, StyleId } from '../types';

export interface Picture {
    canvas: HTMLCanvasElement;
    url: string;
    /** The drawing it was made from, for the comparison. */
    sketchUrl: string;
}

/** Results kept to choose from; older ones are let go. */
const KEPT = 4;

const createSketchClient = () =>
    createWorkerClient<SketchRequest>(
        () => new Worker(new URL('../lib/sketch.worker.ts', import.meta.url), { type: 'module' }),
        ({ sketch }) => [sketch.pixels],
    );

const toUrl = (canvas: HTMLCanvasElement) =>
    new Promise<string>((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error(TOO_LARGE)))),
    );

const release = (picture: Picture) => {
    URL.revokeObjectURL(picture.url);
    URL.revokeObjectURL(picture.sketchUrl);
};

export function useSketchToImage() {
    const [style, setStyle] = useState<StyleId>('photo');
    const [follow, setFollow] = useState<FollowId>('balanced');
    const [description, setDescription] = useState('');
    const [done, setDone] = useState<number | null>(null);
    const [pictures, setPictures] = useState<Picture[]>([]);
    const [selected, setSelected] = useState(0);
    const [saved, setSaved] = useState(true);
    const [error, setError] = useState('');
    /** The last drawing was lines on white, which the model colours in poorly. */
    const [lineDrawing, setLineDrawing] = useState(false);
    const modelReady = useDownloaded(SKETCH_DOWNLOAD_ID);
    const [client] = useState(createSketchClient);
    const abortRef = useRef<(() => void) | null>(null);
    const picturesRef = useRef(pictures);

    useEffect(() => {
        picturesRef.current = pictures;
    }, [pictures]);
    useEffect(() => client.stop, [client]);
    useEffect(() => () => picturesRef.current.forEach(release), []);
    const cancel = useCallback(() => abortRef.current?.(), []);

    /** Draws a picture from the drawing on `sketch`, whose sides are multiples of 64. */
    const generate = async (sketch: HTMLCanvasElement) => {
        if (done !== null) return;
        const controller = new AbortController();
        abortRef.current = () => controller.abort();
        setError('');
        setDone(0);
        try {
            await assertDownloaded(SKETCH_DOWNLOAD_ID);
            await whenCachingReady();
            const { width, height } = sketch;
            const pixels = context2d(sketch).getImageData(0, 0, width, height).data;
            setLineDrawing(emptyPaper(pixels).lines);
            const { prompt, negative } = STYLES[style];
            const answer = await client.run(
                {
                    type: 'sketch',
                    sketch: { width, height, pixels: pixels.buffer },
                    prompt: stylePrompt(prompt, description),
                    negative,
                    strength: FOLLOWS[follow].strength,
                    seed: crypto.getRandomValues(new Uint32Array(1))[0],
                },
                controller.signal,
                { download: () => undefined, progress: setDone },
            );
            const size = detailFrame(width, height);
            const canvas = createCanvas(size.width, size.height);
            context2d(canvas).putImageData(new ImageData(new Uint8ClampedArray(answer), size.width, size.height), 0, 0);
            const picture = { canvas, url: await toUrl(canvas), sketchUrl: await toUrl(sketch) };
            setPictures((list) => {
                list.slice(KEPT - 1).forEach(release);
                return [picture, ...list.slice(0, KEPT - 1)];
            });
            setSelected(0);
            setSaved(false);
        } catch (problem) {
            if (!controller.signal.aborted) {
                setError(
                    isMemoryError(problem)
                        ? TOO_LARGE
                        : problem instanceof Error
                          ? problem.message
                          : 'Drawing failed. Try again.',
                );
            }
        } finally {
            abortRef.current = null;
            setDone(null);
        }
    };

    const exportImage = (format: OutputFormat, quality: number) => {
        const picture = pictures[selected];
        if (!picture) throw new Error('Make a picture first.');
        return exportCanvas(picture.canvas, 'sketch', 'picture', format, quality);
    };

    return {
        style,
        setStyle,
        follow,
        setFollow,
        description,
        setDescription,
        modelReady,
        done,
        cancel,
        generate,
        pictures,
        selected,
        setSelected,
        error,
        lineDrawing,
        unsaved: pictures.length > 0 && !saved,
        markSaved: () => setSaved(true),
        exportImage,
    };
}
