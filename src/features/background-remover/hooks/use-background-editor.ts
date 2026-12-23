import { useState, useRef, useEffect } from 'react';
import { selectSimilar } from '../lib/smart-select';
import { drawBackground, getBgStyle } from '../lib/compose';
import type { BackgroundType } from '../types';
import { useEditHistory } from './use-edit-history';
import { useObjectSelect } from './use-object-select';

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5.0;

export type EditTool = 'brush' | 'object' | 'colour';

const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(2))));

interface Options {
    originalUrl: string;
    resultUrl: string;
    onSave: (blob: Blob) => void;
}

/** State and canvas logic of the background editor: erase and restore, smart select, backgrounds, zoom and save. */
export function useBackgroundEditor({ originalUrl, resultUrl, onSave }: Options) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Editor State
    const [activeTab, setActiveTab] = useState<'manual' | 'background'>('manual');

    // Manual Tools
    const [mode, setMode] = useState<'erase' | 'restore'>('erase');
    const [brushSize, setBrushSize] = useState([30]);
    const [tool, setTool] = useState<EditTool>('brush');
    const [tolerance, setTolerance] = useState([15]);
    const [connected, setConnected] = useState(true);
    const originalPixelsRef = useRef<ImageData | null>(null);
    const seedsRef = useRef<{ x: number; y: number }[]>([]);
    const [leaveOut, setLeaveOut] = useState(false);
    const [selection, setSelection] = useState<Uint8Array | null>(null);
    const overlayRef = useRef<HTMLCanvasElement>(null);

    // Background Tools
    const [bgType, setBgType] = useState<BackgroundType>('transparent');
    const [bgValue, setBgValue] = useState<string>(''); // Hex, Gradient ID, or URL
    const uploadedBgUrlRef = useRef<string | null>(null);
    useEffect(
        () => () => {
            if (uploadedBgUrlRef.current) URL.revokeObjectURL(uploadedBgUrlRef.current);
        },
        [],
    );
    const [bgImageFile, setBgImageFile] = useState<HTMLImageElement | null>(null); // Loaded image for drawing

    // Zoom & Pan
    const [zoom, setZoom] = useState(1);
    const fitZoomRef = useRef(1);
    const lastPointRef = useRef<{ x: number; y: number } | null>(null);

    // Images & State
    const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [canvasDims, setCanvasDims] = useState<{ width: number; height: number } | null>(null);

    const { pushHistory, undo, redo, resetHistory, canUndo, canRedo } = useEditHistory(canvasRef);

    const objectSelect = useObjectSelect({
        active: tool === 'object',
        photo: originalImage,
        size: canvasDims,
        onSelect: setSelection,
    });

    // Cursor
    const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
    const [showCursor, setShowCursor] = useState(false);

    // Initialize Canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const imgResult = new window.Image();
        imgResult.setAttribute('crossOrigin', 'anonymous');
        imgResult.src = resultUrl;

        const imgOriginal = new window.Image();
        imgOriginal.setAttribute('crossOrigin', 'anonymous');
        imgOriginal.src = originalUrl;

        Promise.all([new Promise((r) => (imgResult.onload = r)), new Promise((r) => (imgOriginal.onload = r))]).then(
            () => {
                canvas.width = imgResult.naturalWidth;
                canvas.height = imgResult.naturalHeight;
                setCanvasDims({ width: imgResult.naturalWidth, height: imgResult.naturalHeight });
                originalPixelsRef.current = null;
                seedsRef.current = [];
                setSelection(null);

                ctx.drawImage(imgResult, 0, 0);
                setOriginalImage(imgOriginal);

                const initialState = ctx.getImageData(0, 0, canvas.width, canvas.height);
                resetHistory(initialState);

                // Fit zoom
                const container = containerRef.current;
                if (container) {
                    const padding = 40;
                    const availableW = container.clientWidth - padding;
                    const availableH = container.clientHeight - padding;
                    const scaleW = availableW / imgResult.naturalWidth;
                    const scaleH = availableH / imgResult.naturalHeight;
                    const fitScale = clampZoom(Math.min(scaleW, scaleH, 1));
                    fitZoomRef.current = fitScale;
                    setZoom(fitScale);
                }
            },
        );
    }, [originalUrl, resultUrl, resetHistory]);

    // Paint the selection over the photo so it can be adjusted before it is applied.
    useEffect(() => {
        const overlay = overlayRef.current;
        const ctx = overlay?.getContext('2d');
        if (!overlay || !ctx) return;
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        if (!selection) return;
        const paint = ctx.createImageData(overlay.width, overlay.height);
        for (let i = 0; i < selection.length; i++) {
            if (!selection[i]) continue;
            paint.data[i * 4] = 249;
            paint.data[i * 4 + 1] = 115;
            paint.data[i * 4 + 2] = 22;
            paint.data[i * 4 + 3] = selection[i] === 255 ? 150 : 75;
        }
        ctx.putImageData(paint, 0, 0);
    }, [selection, canvasDims]);

    // Load Background Image if selected
    useEffect(() => {
        if (bgType === 'image' && bgValue) {
            const img = new window.Image();
            img.crossOrigin = 'anonymous';
            img.src = bgValue;
            img.onload = () => setBgImageFile(img);
        }
    }, [bgType, bgValue]);

    // Intercept Ctrl/Cmd + wheel (and trackpad pinch) as non-passive so the browser page does not zoom.
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const onWheel = (e: WheelEvent) => {
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            setZoom((prev) => clampZoom(prev + delta));
        };

        container.addEventListener('wheel', onWheel, { passive: false });
        return () => container.removeEventListener('wheel', onWheel);
    }, []);

    // Main interaction Logic
    const handleZoomIn = () => setZoom((prev) => clampZoom(prev + 0.25));
    const handleZoomOut = () => setZoom((prev) => clampZoom(prev - 0.25));
    const handleFitZoom = () => setZoom(fitZoomRef.current);

    const getCanvasPoint = (e: React.MouseEvent | React.TouchEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        let clientX = 0;
        let clientY = 0;
        if ('touches' in e) {
            if (e.touches.length === 0) return { x: 0, y: 0 };
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = (e as React.MouseEvent).clientX;
            clientY = (e as React.MouseEvent).clientY;
        }
        return {
            x: (clientX - rect.left) * (canvas.width / rect.width),
            y: (clientY - rect.top) * (canvas.height / rect.height),
        };
    };

    const paintStroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
        if (!originalImage || !canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        const scaleFactor = Math.max(canvasDims?.width || 1000, canvasDims?.height || 1000) / 1000;
        const diameter = brushSize[0] * scaleFactor;

        ctx.save();
        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = diameter;

        if (from.x === to.x && from.y === to.y) {
            ctx.arc(to.x, to.y, diameter / 2, 0, Math.PI * 2);
            if (mode === 'erase') {
                ctx.globalCompositeOperation = 'destination-out';
                ctx.fill();
            } else {
                ctx.clip();
                ctx.globalCompositeOperation = 'source-over';
                // A very large photo was reduced before the cut-out, so the original has to be drawn at that size.
                ctx.drawImage(originalImage, 0, 0, ctx.canvas.width, ctx.canvas.height);
            }
        } else {
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            if (mode === 'erase') {
                ctx.globalCompositeOperation = 'destination-out';
                ctx.stroke();
            } else {
                // Draw the restored stroke onto a temporary mask or clip along interpolated steps.
                const dist = Math.hypot(to.x - from.x, to.y - from.y);
                const step = Math.max(1, diameter / 4);
                const steps = Math.ceil(dist / step);
                ctx.beginPath();
                for (let i = 0; i <= steps; i++) {
                    const t = i / steps;
                    const px = from.x + (to.x - from.x) * t;
                    const py = from.y + (to.y - from.y) * t;
                    ctx.moveTo(px + diameter / 2, py);
                    ctx.arc(px, py, diameter / 2, 0, Math.PI * 2);
                }
                ctx.clip();
                ctx.globalCompositeOperation = 'source-over';
                ctx.drawImage(originalImage, 0, 0, ctx.canvas.width, ctx.canvas.height);
            }
        }
        ctx.restore();
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing || !originalImage || !canvasRef.current || activeTab !== 'manual') return;
        const point = getCanvasPoint(e);
        const from = lastPointRef.current ?? point;
        paintStroke(from, point);
        lastPointRef.current = point;
    };

    const getOriginalPixels = () => {
        const canvas = canvasRef.current;
        if (!canvas || !originalImage) return null;
        if (!originalPixelsRef.current) {
            const scratch = document.createElement('canvas');
            scratch.width = canvas.width;
            scratch.height = canvas.height;
            const scratchCtx = scratch.getContext('2d', { willReadFrequently: true });
            if (!scratchCtx) return null;
            scratchCtx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
            originalPixelsRef.current = scratchCtx.getImageData(0, 0, canvas.width, canvas.height);
        }
        return originalPixelsRef.current;
    };

    // Each click adds a spot; the range and the touching switch then reshape them all before they are applied.
    const refreshSelection = (range: number, touching: boolean) => {
        const source = getOriginalPixels();
        if (!source || seedsRef.current.length === 0) return;
        const { data, width, height } = source;
        const areas = seedsRef.current.map(({ x, y }) => selectSimilar(data, width, height, x, y, range, touching));
        setSelection(areas.reduce((all, area) => all.map((value, i) => Math.max(value, area[i]))));
    };

    const clearSelection = () => {
        seedsRef.current = [];
        objectSelect.clear();
        setSelection(null);
    };

    // Erases or restores the selected area, depending on the mode.
    const applySelection = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d', { willReadFrequently: true });
        const source = getOriginalPixels();
        if (!canvas || !ctx || !source || !selection) return;

        // The original's colours with the selection as opacity: erasing cuts it out, restoring paints it back.
        const layer = new ImageData(new Uint8ClampedArray(source.data), source.width, source.height);
        for (let i = 0; i < selection.length; i++)
            layer.data[i * 4 + 3] = Math.min(selection[i], source.data[i * 4 + 3]);
        const layerCanvas = document.createElement('canvas');
        layerCanvas.width = source.width;
        layerCanvas.height = source.height;
        layerCanvas.getContext('2d')?.putImageData(layer, 0, 0);

        ctx.save();
        ctx.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over';
        ctx.drawImage(layerCanvas, 0, 0);
        ctx.restore();
        clearSelection();
        pushHistory();
    };

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        if (activeTab !== 'manual') return;
        const point = getCanvasPoint(e);
        if (tool === 'object') {
            objectSelect.pick(point.x, point.y, !leaveOut);
            return;
        }
        if (tool === 'colour') {
            seedsRef.current.push(point);
            refreshSelection(tolerance[0], connected);
            return;
        }
        setIsDrawing(true);
        lastPointRef.current = point;
        paintStroke(point, point);
    };

    const stopDrawing = () => {
        lastPointRef.current = null;
        if (isDrawing) {
            setIsDrawing(false);
            pushHistory();
        }
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        setCursorPos({ x: e.clientX, y: e.clientY });
        if (!showCursor) setShowCursor(true);
        draw(e);
    };

    const handleMouseEnter = () => setShowCursor(true);
    const handleMouseLeave = () => {
        setShowCursor(false);
        stopDrawing();
    };

    const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        // Cleared so picking the same image again still fires a change.
        e.target.value = '';
        if (file) {
            if (uploadedBgUrlRef.current) URL.revokeObjectURL(uploadedBgUrlRef.current);
            const url = URL.createObjectURL(file);
            uploadedBgUrlRef.current = url;
            setBgType('image');
            setBgValue(url);
        }
    };

    const selectBackground = (type: BackgroundType, value: string) => {
        setBgType(type);
        setBgValue(value);
    };

    const handleSave = () => {
        if (!canvasRef.current || !canvasDims) return;

        // Create temporary canvas for composition
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvasDims.width;
        tempCanvas.height = canvasDims.height;
        const ctx = tempCanvas.getContext('2d');
        if (!ctx) return;

        // 1. Draw Background
        drawBackground(ctx, tempCanvas, bgType, bgValue, bgImageFile);

        // 2. Draw Foreground (Main Canvas)
        ctx.drawImage(canvasRef.current, 0, 0);

        tempCanvas.toBlob((blob) => {
            if (blob) onSave(blob);
        }, 'image/png');
    };

    const scaleFactor = Math.max(canvasDims?.width || 1000, canvasDims?.height || 1000) / 1000;

    return {
        canvasRef,
        containerRef,
        overlayRef,
        activeTab,
        setActiveTab,
        mode,
        setMode,
        tool,
        setTool,
        brushSize,
        setBrushSize,
        tolerance,
        setTolerance,
        connected,
        setConnected,
        selection,
        objectSelect,
        leaveOut,
        setLeaveOut,
        refreshSelection,
        clearSelection,
        applySelection,
        bgType,
        bgValue,
        selectBackground,
        handleBgUpload,
        bgStyle: getBgStyle(bgType, bgValue),
        zoom,
        handleZoomIn,
        handleZoomOut,
        handleFitZoom,
        canvasDims,
        scaleFactor,
        cursorPos,
        showCursor,
        startDrawing,
        stopDrawing,
        draw,
        handleMouseMove,
        handleMouseEnter,
        handleMouseLeave,
        undo,
        redo,
        canUndo,
        canRedo,
        handleSave,
    };
}
