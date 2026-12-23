import { useCallback, useEffect, useRef, useState } from 'react';
import { refine, type Point } from '@/features/click-to-cut/lib/mask';
import { CUT_MODELS, type CutModelId } from '@/features/click-to-cut/lib/models';
import type { SamRequest, SamResponse } from '@/features/click-to-cut/lib/sam.worker';
import { context2d, createCanvas } from '@/lib/canvas-image';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloaded } from '@/lib/downloads/use-downloads';

const MODEL: CutModelId = 'light';
export const OBJECT_MODEL_DOWNLOAD = CUT_MODELS[MODEL].downloadId;
/** The model looks at 1024 px; a larger copy only costs memory. */
const VIEW_SIDE = 2048;

interface Options {
    /** The model starts, and looks at the photo, once the tool is chosen. */
    active: boolean;
    photo: HTMLImageElement | null;
    /** The size of the canvas being edited, which the selection has to match. */
    size: { width: number; height: number } | null;
    onSelect: (selection: Uint8Array | null) => void;
}

/** Selects a whole object from clicks on it, with the model of Click to Cut. */
export function useObjectSelect({ active, photo, size, onSelect }: Options) {
    const saved = useDownloaded(OBJECT_MODEL_DOWNLOAD);
    const [status, setStatus] = useState<'idle' | 'looking' | 'ready' | 'finding'>('idle');
    const [error, setError] = useState('');
    const worker = useRef<Worker | null>(null);
    const latest = useRef(0);
    const points = useRef<Point[]>([]);
    const seen = useRef<{ photo: HTMLImageElement; width: number; height: number } | null>(null);
    const deliver = useRef<(mask: Uint8Array) => void>(() => {});

    useEffect(() => {
        deliver.current = (mask) => {
            if (!seen.current || !size) return;
            const { width, height } = seen.current;
            const alpha = refine(mask, width, height, 1, 1);
            const small = new ImageData(width, height);
            alpha.forEach((value, i) => (small.data[i * 4 + 3] = value));
            const from = createCanvas(width, height);
            context2d(from).putImageData(small, 0, 0);
            const to = createCanvas(size.width, size.height);
            context2d(to).drawImage(from, 0, 0, size.width, size.height);
            const { data } = context2d(to).getImageData(0, 0, size.width, size.height);
            onSelect(Uint8Array.from({ length: size.width * size.height }, (_, i) => data[i * 4 + 3]));
        };
    }, [size, onSelect]);

    const send = useCallback((request: SamRequest, transfer: Transferable[] = []) => {
        if (!worker.current) {
            const started = new Worker(new URL('../../click-to-cut/lib/sam.worker.ts', import.meta.url), {
                type: 'module',
            });
            const fail = (message: string) => {
                seen.current = null;
                setStatus('idle');
                setError(message);
            };
            started.onerror = () => {
                started.terminate();
                worker.current = null;
                fail('The selection model stopped. Use Similar colour or the brush, or reload the page.');
            };
            started.onmessage = ({ data }: MessageEvent<SamResponse>) => {
                if (data.id !== latest.current) return;
                if (data.type === 'error') return fail(`The object could not be selected: ${data.error}`);
                setStatus('ready');
                if (data.type === 'mask') deliver.current(data.mask);
            };
            worker.current = started;
        }
        worker.current.postMessage(request, transfer);
    }, []);

    useEffect(() => () => worker.current?.terminate(), []);

    // The slow look at the photo happens once per photo.
    useEffect(() => {
        if (!active || !saved || !photo || seen.current?.photo === photo) return;
        let stale = false;
        void detectDevice().then(({ f16 }) => {
            if (stale) return;
            const scale = Math.min(1, VIEW_SIDE / Math.max(photo.naturalWidth, photo.naturalHeight));
            const width = Math.round(photo.naturalWidth * scale);
            const height = Math.round(photo.naturalHeight * scale);
            const context = context2d(createCanvas(width, height));
            context.drawImage(photo, 0, 0, width, height);
            const image = context.getImageData(0, 0, width, height);
            seen.current = { photo, width, height };
            points.current = [];
            setError('');
            setStatus('looking');
            send({ id: ++latest.current, type: 'encode', model: MODEL, device: f16 ? 'webgpu' : 'wasm', image }, [
                image.data.buffer,
            ]);
        });
        return () => {
            stale = true;
        };
    }, [active, saved, photo, send]);

    /** Adds a click, in canvas pixels: on the object, or on something the selection should leave out. */
    const pick = (x: number, y: number, keep: boolean) => {
        if (!seen.current || !size || status === 'idle' || status === 'looking') return;
        const { width, height } = seen.current;
        const point = { x: (x * width) / size.width, y: (y * height) / size.height, keep };
        const next = [...points.current, point];
        if (!next.some((entry) => entry.keep)) return;
        points.current = next;
        setStatus('finding');
        send({ id: ++latest.current, type: 'decode', points: next, box: null });
    };

    const clear = () => {
        points.current = [];
        if (status !== 'finding') return;
        latest.current++;
        setStatus('ready');
    };

    return { saved, status, error, pick, clear };
}
