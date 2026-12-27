import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { context2d, createCanvas } from '@/lib/canvas-image';
import { drawBackground, getBgStyle } from '../lib/compose';
import { brushTouch, keepLines, type ClickOptions } from '../lib/smart-fix';
import type { BackgroundType } from '../types';
import { useCanvasView, type Spot } from './use-canvas-view';
import { useEditHistory } from './use-edit-history';
import { useObjectSelect } from './use-object-select';
import { useSmartFix } from './use-smart-fix';

export type EditTool = 'click' | 'brush' | 'object';
export type EditMode = 'erase' | 'restore';
export type ClickMode = 'auto' | EditMode;

/** The colour range slider runs from 1 to 100 and covers this many of the 255 steps. */
const RANGE_STEPS = 1.2;
const BRUSH_LIMITS = [2, 300] as const;

interface Mask {
    width: number;
    height: number;
    data: Uint8Array;
}

interface Options {
    originalUrl: string;
    resultUrl: string;
    onSave: (blob: Blob) => void;
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('The picture could not be opened'));
        image.src = url;
    });
}

/** A canvas that is as opaque as the mask says. */
function maskCanvas({ width, height, data }: Mask) {
    const canvas = createCanvas(width, height);
    const pixels = new ImageData(width, height);
    data.forEach((value, i) => (pixels.data[i * 4 + 3] = value));
    context2d(canvas).putImageData(pixels, 0, 0);
    return canvas;
}

/** State and canvas logic of the cut-out editor. */
export function useBackgroundEditor({ originalUrl, resultUrl, onSave }: Options) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
    const [size, setSize] = useState<{ width: number; height: number } | null>(null);
    const [failed, setFailed] = useState('');

    const [activeTab, setActiveTab] = useState<'fix' | 'background'>('fix');
    const [tool, setTool] = useState<EditTool>('click');
    const [clickMode, setClickMode] = useState<ClickMode>('auto');
    const [range, setRange] = useState(25);
    const [everywhere, setEverywhere] = useState(false);
    const [brushMode, setBrushMode] = useState<EditMode>('erase');
    const [brushSize, setBrushSize] = useState(40);
    const [stopAtEdges, setStopAtEdges] = useState(true);
    const [selection, setSelection] = useState<Uint8Array | null>(null);
    const [leaveOut, setLeaveOut] = useState(false);
    const [comparing, setComparing] = useState(false);
    const lastSpot = useRef<Spot | null>(null);

    const [bgType, setBgType] = useState<BackgroundType>('transparent');
    const [bgValue, setBgValue] = useState('');
    const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
    const uploadedBgUrl = useRef<string | null>(null);

    const { guide, guideSize, flaws, preview, open, refresh, at, hover, clearPreview } = useSmartFix();
    const recheck = useCallback(() => {
        if (canvasRef.current) refresh(canvasRef.current);
    }, [refresh]);
    const { pushHistory, undo, redo, resetHistory, canUndo, canRedo } = useEditHistory(canvasRef, recheck);
    const objectSelect = useObjectSelect({ active: tool === 'object', photo, size, onSelect: setSelection });

    useEffect(() => {
        let stale = false;
        Promise.all([loadImage(resultUrl), loadImage(originalUrl)])
            .then(([cutout, original]) => {
                const canvas = canvasRef.current;
                if (stale || !canvas) return;
                canvas.width = cutout.naturalWidth;
                canvas.height = cutout.naturalHeight;
                const context = context2d(canvas);
                context.drawImage(cutout, 0, 0);
                resetHistory(context.getImageData(0, 0, canvas.width, canvas.height));
                setPhoto(original);
                setSize({ width: canvas.width, height: canvas.height });
                open(original, canvas);
                refresh(canvas);
            })
            .catch((problem: unknown) => {
                if (!stale) setFailed(problem instanceof Error ? problem.message : 'The picture could not be opened');
            });
        return () => {
            stale = true;
        };
    }, [originalUrl, resultUrl, resetHistory, open, refresh]);

    useEffect(
        () => () => {
            if (uploadedBgUrl.current) URL.revokeObjectURL(uploadedBgUrl.current);
        },
        [],
    );

    /** Takes the masked part away, or paints it back from the photo. The mask may be smaller than the canvas. */
    const paint = (mask: Mask, mode: EditMode, box = { x: 0, y: 0, width: mask.width, height: mask.height }) => {
        const canvas = canvasRef.current;
        const full = guide.current;
        if (!canvas || !photo || !full) return;
        const [sx, sy] = [canvas.width / full.width, canvas.height / full.height];
        const isWhole = mask.width === canvas.width && mask.height === canvas.height;
        const place = isWhole
            ? { x: 0, y: 0, width: canvas.width, height: canvas.height }
            : { x: box.x * sx, y: box.y * sy, width: box.width * sx, height: box.height * sy };
        const context = context2d(canvas);
        const shape = maskCanvas(mask);
        context.save();
        if (mode === 'erase') {
            context.globalCompositeOperation = 'destination-out';
            context.drawImage(shape, place.x, place.y, place.width, place.height);
        } else {
            const layer = createCanvas(Math.max(1, Math.ceil(place.width)), Math.max(1, Math.ceil(place.height)));
            const layerContext = context2d(layer);
            // A very large photo was reduced before the cut-out, so the original has to be drawn at that size.
            layerContext.drawImage(photo, -place.x, -place.y, canvas.width, canvas.height);
            layerContext.globalCompositeOperation = 'destination-in';
            layerContext.drawImage(shape, 0, 0, place.width, place.height);
            context.drawImage(layer, place.x, place.y);
        }
        context.restore();
    };

    const commit = () => {
        pushHistory();
        recheck();
    };

    const applyToGuide = (data: Uint8Array, mode: EditMode) => {
        if (!guideSize) return;
        paint({ ...guideSize, data }, mode);
        commit();
    };

    const clickOptions = (nextRange = range): ClickOptions => ({
        range: nextRange * RANGE_STEPS,
        everywhere,
        only: clickMode === 'auto' ? undefined : clickMode,
    });
    const share = ({ x, y }: Spot) => (size ? ([x / size.width, y / size.height] as const) : ([0, 0] as const));

    const brushScale = size ? Math.max(size.width, size.height) / 1000 : 1;

    /** One piece of a stroke with a plain round brush. */
    const plainStroke = (from: Spot, to: Spot) => {
        const canvas = canvasRef.current;
        if (!canvas || !photo) return;
        const context = context2d(canvas);
        const diameter = brushSize * brushScale;
        context.save();
        context.lineCap = 'round';
        context.lineWidth = diameter;
        if (brushMode === 'erase') {
            context.globalCompositeOperation = 'destination-out';
        } else {
            const pattern = context.createPattern(photo, 'no-repeat');
            pattern?.setTransform(
                new DOMMatrix().scale(canvas.width / photo.naturalWidth, canvas.height / photo.naturalHeight),
            );
            if (pattern) context.strokeStyle = pattern;
        }
        context.beginPath();
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
        context.stroke();
        context.restore();
    };

    /** One piece of a stroke that only takes the colour under the middle of the brush. */
    const smartStroke = (from: Spot, to: Spot) => {
        const full = guide.current;
        if (!full || !size) return;
        const scale = full.width / size.width;
        const radius = Math.max(1, (brushSize * brushScale * scale) / 2);
        const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / Math.max(1, radius / scale / 2));
        const touched = new Set<number>();
        for (let i = steps === 0 ? 0 : 1; i <= steps; i++) {
            const t = steps === 0 ? 0 : i / steps;
            const x = (from.x + (to.x - from.x) * t) * scale;
            const y = (from.y + (to.y - from.y) * t) * scale;
            brushTouch(full, x, y, radius, range * RANGE_STEPS).forEach((pixel) => touched.add(pixel));
        }
        const left = Math.max(0, Math.floor(Math.min(from.x, to.x) * scale - radius));
        const top = Math.max(0, Math.floor(Math.min(from.y, to.y) * scale - radius));
        const width = Math.min(full.width, Math.ceil(Math.max(from.x, to.x) * scale + radius) + 1) - left;
        const height = Math.min(full.height, Math.ceil(Math.max(from.y, to.y) * scale + radius) + 1) - top;
        if (width <= 0 || height <= 0) return;
        const data = new Uint8Array(width * height);
        for (const pixel of touched) {
            const x = (pixel % full.width) - left;
            const y = Math.floor(pixel / full.width) - top;
            if (x >= 0 && y >= 0 && x < width && y < height) data[y * width + x] = 255;
        }
        paint({ width, height, data }, brushMode, { x: left, y: top, width, height });
    };

    const stroke = stopAtEdges ? smartStroke : plainStroke;

    const view = useCanvasView({
        frameRef,
        canvasRef,
        size,
        onStart: (spot) => {
            if (activeTab !== 'fix') return;
            if (tool === 'object') return objectSelect.pick(spot.x, spot.y, !leaveOut);
            lastSpot.current = spot;
            if (tool === 'brush') stroke(spot, spot);
        },
        onMove: (spot, pressed) => {
            if (activeTab !== 'fix') return;
            if (tool === 'click' && !pressed) return hover(...share(spot), clickOptions());
            if (tool !== 'brush' || !pressed || !lastSpot.current) return;
            stroke(lastSpot.current, spot);
            lastSpot.current = spot;
        },
        onEnd: () => {
            const spot = lastSpot.current;
            lastSpot.current = null;
            if (!spot) return;
            if (tool === 'brush') return commit();
            const fix = at(...share(spot), clickOptions());
            if (fix) applyToGuide(fix.mask, fix.mode);
        },
        onAbort: () => {
            // The dot the first finger painted is kept as a step, so Undo can take it back.
            if (lastSpot.current && tool === 'brush') commit();
            lastSpot.current = null;
        },
    });

    // Shortcuts for the tools. Undo and redo have their own.
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target instanceof HTMLElement ? event.target : null;
            if (event.ctrlKey || event.metaKey || event.altKey || target?.closest('input:not([type="radio"])')) return;
            const step = (by: number) =>
                setBrushSize((current) => Math.min(BRUSH_LIMITS[1], Math.max(BRUSH_LIMITS[0], current + by)));
            const actions: Record<string, () => void> = {
                '[': () => step(-6),
                ']': () => step(6),
                c: () => setTool('click'),
                b: () => setTool('brush'),
                e: () => setBrushMode('erase'),
                r: () => setBrushMode('restore'),
            };
            actions[event.key.toLowerCase()]?.();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const clearSelection = () => {
        objectSelect.clear();
        setSelection(null);
    };

    const chooseTool = (next: EditTool) => {
        clearSelection();
        clearPreview();
        setTool(next);
    };

    const applySelection = (action: EditMode | 'only') => {
        if (!selection || !size) return;
        if (action === 'only') {
            paint({ ...size, data: selection.map((value) => 255 - value) }, 'erase');
            paint({ ...size, data: selection }, 'restore');
        } else {
            paint({ ...size, data: selection }, action);
        }
        clearSelection();
        commit();
    };

    /** Clears the colour inside the subject and leaves its lines. */
    const linesOnly = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = context2d(canvas);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        keepLines(pixels);
        context.putImageData(pixels, 0, 0);
        commit();
    };

    /** Brings the cut-out back to what the editor was opened with. */
    const startOver = async () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const cutout = await loadImage(resultUrl);
        const context = context2d(canvas);
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(cutout, 0, 0);
        commit();
    };

    const selectBackground = async (type: BackgroundType, value: string) => {
        setBgType(type);
        setBgValue(value);
        setBgImage(type === 'image' ? await loadImage(value) : null);
    };

    const uploadBackground = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        // Cleared so picking the same image again still fires a change.
        event.target.value = '';
        if (!file) return;
        if (uploadedBgUrl.current) URL.revokeObjectURL(uploadedBgUrl.current);
        uploadedBgUrl.current = URL.createObjectURL(file);
        void selectBackground('image', uploadedBgUrl.current);
    };

    const save = () => {
        if (!canvasRef.current || !size) return;
        const output = createCanvas(size.width, size.height);
        const context = context2d(output);
        drawBackground(context, output, bgType, bgValue, bgImage);
        context.drawImage(canvasRef.current, 0, 0);
        output.toBlob((blob) => {
            if (blob) onSave(blob);
        }, 'image/png');
    };

    return {
        canvasRef,
        frameRef,
        size,
        failed,
        view,
        activeTab,
        setActiveTab,
        tool,
        chooseTool,
        click: { mode: clickMode, setMode: setClickMode, range, setRange, everywhere, setEverywhere },
        brush: {
            mode: brushMode,
            setMode: setBrushMode,
            size: brushSize,
            setSize: setBrushSize,
            limits: BRUSH_LIMITS,
            stopAtEdges,
            setStopAtEdges,
            pixels: brushSize * brushScale * view.zoom,
        },
        object: { ...objectSelect, selection, leaveOut, setLeaveOut, apply: applySelection, clearSelection },
        guideSize,
        flaws,
        preview,
        clearPreview,
        applyToGuide,
        linesOnly,
        startOver,
        comparing,
        setComparing,
        background: { type: bgType, value: bgValue, select: selectBackground, upload: uploadBackground },
        backgroundStyle: getBgStyle(bgType, bgValue),
        undo,
        redo,
        canUndo,
        canRedo,
        save,
    };
}
