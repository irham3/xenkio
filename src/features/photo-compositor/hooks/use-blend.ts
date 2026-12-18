import { useCallback, useEffect, useRef, useState } from 'react';
import { BLEND_DELAY_MS, PREVIEW_BLEND_PIXELS } from '../constants';
import type { Layers, Look, Patch, Placement } from '../lib/composite';
import type { BlendRequest, BlendResponse } from '../lib/blend.worker';
import { cropFor } from '../lib/layers';

type BlendLayers = Layers & { cut: CanvasImageSource };

interface Ready extends Patch {
    key: string;
    layers: BlendLayers;
}

const keyOf = (layers: BlendLayers, placement: Placement, look: Look, ai: boolean) =>
    JSON.stringify([placement, look, ai, layers.subject.width, layers.subject.height]);

/**
 * The full blend, run in a worker once the subject has been still for a moment. While it moves, or
 * until the blend is back, `patch` is null and the quick preview shows instead.
 */
export function useBlend(layers: BlendLayers | null, placement: Placement | null, look: Look, ai: boolean) {
    const workerRef = useRef<Worker | null>(null);
    const pending = useRef(new Map<number, (response: BlendResponse) => void>());
    const nextId = useRef(0);
    const [ready, setReady] = useState<Ready | null>(null);
    const [blending, setBlending] = useState(false);

    useEffect(
        () => () => {
            workerRef.current?.terminate();
            workerRef.current = null;
        },
        [],
    );

    /** Blends the subject at up to `maxPixels`; resolves to null when the subject is off the picture. */
    const run = useCallback(
        (source: BlendLayers, at: Placement, settings: Look, useAi: boolean, maxPixels: number, maxScale: number) => {
            const crop = cropFor(source, source.cut, at, settings, maxPixels, maxScale);
            if (!crop) return Promise.resolve(null);
            const worker = (workerRef.current ??= createWorker(pending.current));
            const id = ++nextId.current;
            const request: BlendRequest = {
                id,
                width: crop.background.width,
                height: crop.background.height,
                background: crop.background.data,
                subject: crop.subject.data,
                subjectHeight: crop.subjectHeight,
                settings: {
                    match: settings.match,
                    edges: settings.edges,
                    wrap: settings.wrap,
                    grain: settings.grain,
                    feather: settings.feather,
                },
                seed: id,
                ai: useAi,
            };
            return new Promise<Patch | null>((resolve, reject) => {
                pending.current.set(id, (response) => {
                    if ('error' in response) return reject(new Error(response.error));
                    const canvas = document.createElement('canvas');
                    canvas.width = request.width;
                    canvas.height = request.height;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return reject(new Error('This browser cannot draw pictures (no 2D canvas).'));
                    ctx.putImageData(new ImageData(response.pixels, request.width, request.height), 0, 0);
                    resolve({ image: canvas, x: crop.x, y: crop.y, width: crop.width, height: crop.height });
                });
                worker.postMessage(request, [request.background.buffer, request.subject.buffer]);
            });
        },
        [],
    );

    const key = layers && placement ? keyOf(layers, placement, look, ai) : null;

    useEffect(() => {
        if (!layers || !placement || !key) return;
        let live = true;
        const timer = setTimeout(() => {
            setBlending(true);
            run(layers, placement, look, ai, PREVIEW_BLEND_PIXELS, 1)
                .then((patch) => {
                    if (!live) return;
                    setReady(patch ? { ...patch, key, layers } : null);
                })
                .catch(() => live && setReady(null))
                .finally(() => live && setBlending(false));
        }, BLEND_DELAY_MS);
        return () => {
            live = false;
            clearTimeout(timer);
        };
    }, [layers, placement, look, ai, key, run]);

    const patch = ready && ready.key === key && ready.layers === layers ? ready : null;
    return { patch, blending: blending || (key !== null && !patch), run };
}

function createWorker(pending: Map<number, (response: BlendResponse) => void>) {
    const worker = new Worker(new URL('../lib/blend.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<BlendResponse>) => {
        pending.get(data.id)?.(data);
        pending.delete(data.id);
    };
    return worker;
}
