import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import type { Annotation, AnnotationTool, Point, TextAnnotation } from '../types';
import type { TextInputState } from '../components/text-input-overlay';
import { renderAnnotation, getBoundingBox, hitTest } from '../lib/draw';
import { TOOLS } from '../constants';
import { useAnnotationHistory } from './use-annotation-history';

const MAX_CANVAS_SIDE = 16384;
const MAX_CANVAS_PIXELS = 100_000_000;

export function useAnnotator() {
    // ── image state ──────────────────────────────────────────────────────────
    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);

    // ── annotation state ─────────────────────────────────────────────────────
    const { annotations, setAnnotations, pushHistory, undo, redo, resetHistory, canUndo, canRedo } =
        useAnnotationHistory();

    // ── tool settings ────────────────────────────────────────────────────────
    const [activeTool, setActiveTool] = useState<AnnotationTool>('arrow');
    const [activeColor, setActiveColor] = useState('#EF4444');
    const [strokeWidth, setStrokeWidth] = useState(3);
    const [fontSize, setFontSize] = useState(24);
    const [fillShape, setFillShape] = useState(false);
    const [fillOpacity, setFillOpacity] = useState(0.2);
    const [zoom, setZoom] = useState(1);

    // ── drawing state ────────────────────────────────────────────────────────
    const isDrawing = useRef(false);
    const drawStart = useRef<Point>({ x: 0, y: 0 });
    const currentFreehand = useRef<Point[]>([]);
    const [previewAnnotation, setPreviewAnnotation] = useState<Annotation | null>(null);

    // ── text input state ─────────────────────────────────────────────────────
    const [textInput, setTextInput] = useState<TextInputState | null>(null);
    const [fileName, setFileName] = useState('image');

    // ── selection state ──────────────────────────────────────────────────────
    const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
    const draggedAnnotationInitial = useRef<Annotation | null>(null);

    // ── refs ─────────────────────────────────────────────────────────────────
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // ─────────────────────────────────────────────────────────────────────────
    // Render canvas
    // ─────────────────────────────────────────────────────────────────────────

    const renderCanvas = useCallback(
        (anns: Annotation[], preview: Annotation | null, activeSelId: string | null) => {
            const canvas = canvasRef.current;
            if (!canvas || !imageEl) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(imageEl, 0, 0, canvas.width, canvas.height);
            anns.forEach((a) => {
                renderAnnotation(ctx, a, imageEl);
                if (a.id === activeSelId) {
                    const box = getBoundingBox(a);
                    ctx.save();
                    ctx.setLineDash([5, 5]);
                    ctx.strokeStyle = '#0278B8';
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(box.minX, box.minY, box.maxX - box.minX, box.maxY - box.minY);
                    ctx.restore();
                }
            });
            if (preview) renderAnnotation(ctx, preview, imageEl);
        },
        [imageEl],
    );

    useEffect(() => {
        renderCanvas(annotations, previewAnnotation, selectedAnnotationId);
    }, [annotations, previewAnnotation, selectedAnnotationId, renderCanvas]);

    // Revoke the object URL when the image is replaced or on unmount
    useEffect(() => {
        if (!imageSrc) return;
        return () => URL.revokeObjectURL(imageSrc);
    }, [imageSrc]);

    const loadImage = useCallback(
        (src: string) => {
            const img = new Image();
            img.onerror = () => {
                toast.error('Could not load this image.');
                setImageSrc(null);
            };
            img.onload = () => {
                setImageEl(img);
                const canvas = canvasRef.current;
                if (!canvas) return;
                // Past the browser's canvas limits the canvas would stay blank, so very large photos are scaled to fit.
                const fit = Math.min(
                    1,
                    MAX_CANVAS_SIDE / Math.max(img.naturalWidth, img.naturalHeight),
                    Math.sqrt(MAX_CANVAS_PIXELS / (img.naturalWidth * img.naturalHeight)),
                );
                canvas.width = Math.max(1, Math.floor(img.naturalWidth * fit));
                canvas.height = Math.max(1, Math.floor(img.naturalHeight * fit));
                resetHistory();
                setPreviewAnnotation(null);
                setSelectedAnnotationId(null);
                setTextInput(null);
                setZoom(1);
            };
            img.src = src;
        },
        [resetHistory],
    );

    const handleFile = useCallback(
        (file: File) => {
            if (!file.type.startsWith('image/')) {
                toast.error('Please upload a valid image file.');
                return;
            }
            const src = URL.createObjectURL(file);
            setFileName(file.name.replace(/\.[^/.]+$/, '') || 'image');
            setImageSrc(src);
            loadImage(src);
        },
        [loadImage],
    );

    // Paste handler
    useEffect(() => {
        const handlePaste = (e: ClipboardEvent) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
                if (item.type.startsWith('image/')) {
                    const file = item.getAsFile();
                    if (file) handleFile(file);
                    break;
                }
            }
        };
        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [handleFile]);

    // Keyboard handlers
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const tag = document.activeElement?.tagName.toLowerCase();
            if (tag === 'input' || tag === 'textarea') return;
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                if (e.shiftKey) redo();
                else undo();
                return;
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
                e.preventDefault();
                redo();
                return;
            }
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (activeTool === 'select' && selectedAnnotationId) {
                    const newAnns = annotations.filter((a) => a.id !== selectedAnnotationId);
                    pushHistory(newAnns);
                    setSelectedAnnotationId(null);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeTool, selectedAnnotationId, annotations, pushHistory, undo, redo]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files) => {
            if (files[0]) handleFile(files[0]);
            else toast.error('Please upload a valid image file.');
        },
        accept: { 'image/*': [] },
        multiple: false,
        noClick: !!imageSrc,
        noDrag: !!imageSrc,
    });

    // ─────────────────────────────────────────────────────────────────────────
    // Canvas coordinate helpers
    // ─────────────────────────────────────────────────────────────────────────

    const getCanvasPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>): Point => {
        const canvas = e.currentTarget;
        const rect = canvas.getBoundingClientRect();
        return {
            x: ((e.clientX - rect.left) / rect.width) * canvas.width,
            y: ((e.clientY - rect.top) / rect.height) * canvas.height,
        };
    }, []);

    // Position inside the zoomed wrapper (its CSS pixels are scaled by `zoom`)
    const getScreenPoint = useCallback(
        (e: React.PointerEvent<HTMLCanvasElement>) => {
            const canvas = e.currentTarget;
            const rect = canvas.getBoundingClientRect();
            return {
                screenX: (e.clientX - rect.left) / zoom,
                screenY: (e.clientY - rect.top) / zoom,
                scale: rect.width / zoom / canvas.width,
            };
        },
        [zoom],
    );

    // ─────────────────────────────────────────────────────────────────────────
    // Annotation ID
    // ─────────────────────────────────────────────────────────────────────────

    const nextId = useCallback(() => crypto.randomUUID(), []);

    const handlePointerDown = useCallback(
        (e: React.PointerEvent<HTMLCanvasElement>) => {
            if (activeTool === 'select') {
                const pt = getCanvasPoint(e);
                let hitId: string | null = null;
                for (let i = annotations.length - 1; i >= 0; i--) {
                    if (hitTest(pt, annotations[i])) {
                        hitId = annotations[i].id;
                        break;
                    }
                }
                setSelectedAnnotationId(hitId);
                if (hitId) {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    isDrawing.current = true;
                    drawStart.current = pt;
                    draggedAnnotationInitial.current = annotations.find((a) => a.id === hitId) ?? null;
                }
                return;
            }

            if (activeTool === 'text') {
                const pt = getCanvasPoint(e);
                setTextInput({ canvasX: pt.x, canvasY: pt.y, ...getScreenPoint(e) });
                return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            isDrawing.current = true;
            const pt = getCanvasPoint(e);
            drawStart.current = pt;
            if (activeTool === 'freehand') {
                currentFreehand.current = [pt];
            }
        },
        [activeTool, getCanvasPoint, getScreenPoint, annotations],
    );

    const handlePointerMove = useCallback(
        (e: React.PointerEvent<HTMLCanvasElement>) => {
            if (!isDrawing.current) return;
            const pt = getCanvasPoint(e);
            const start = drawStart.current;

            if (activeTool === 'select') {
                if (selectedAnnotationId && draggedAnnotationInitial.current) {
                    const dx = pt.x - start.x;
                    const dy = pt.y - start.y;
                    const initial = draggedAnnotationInitial.current;

                    const shiftPoint = (p: Point) => ({ x: p.x + dx, y: p.y + dy });
                    let moved: Annotation;
                    switch (initial.type) {
                        case 'arrow':
                        case 'line':
                        case 'rectangle':
                        case 'sensor':
                            moved = { ...initial, start: shiftPoint(initial.start), end: shiftPoint(initial.end) };
                            break;
                        case 'ellipse':
                            moved = { ...initial, center: shiftPoint(initial.center) };
                            break;
                        case 'freehand':
                            moved = { ...initial, points: initial.points.map(shiftPoint) };
                            break;
                        case 'text':
                            moved = { ...initial, position: shiftPoint(initial.position) };
                            break;
                    }

                    setAnnotations((prev) => prev.map((a) => (a.id === selectedAnnotationId ? moved : a)));
                }
                return;
            }

            let preview: Annotation | null = null;

            switch (activeTool) {
                case 'arrow':
                    preview = { id: '__preview__', type: 'arrow', color: activeColor, strokeWidth, start, end: pt };
                    break;
                case 'rectangle':
                    preview = {
                        id: '__preview__',
                        type: 'rectangle',
                        color: activeColor,
                        strokeWidth,
                        start,
                        end: pt,
                        fill: fillShape,
                        fillOpacity,
                    };
                    break;
                case 'ellipse': {
                    const cx = (start.x + pt.x) / 2;
                    const cy = (start.y + pt.y) / 2;
                    preview = {
                        id: '__preview__',
                        type: 'ellipse',
                        color: activeColor,
                        strokeWidth,
                        center: { x: cx, y: cy },
                        radiusX: Math.abs(pt.x - start.x) / 2,
                        radiusY: Math.abs(pt.y - start.y) / 2,
                        fill: fillShape,
                        fillOpacity,
                    };
                    break;
                }
                case 'line':
                    preview = { id: '__preview__', type: 'line', color: activeColor, strokeWidth, start, end: pt };
                    break;
                case 'freehand': {
                    currentFreehand.current.push(pt);
                    preview = {
                        id: '__preview__',
                        type: 'freehand',
                        color: activeColor,
                        strokeWidth,
                        points: [...currentFreehand.current],
                    };
                    break;
                }
                case 'sensor':
                    preview = { id: '__preview__', type: 'sensor', color: activeColor, strokeWidth, start, end: pt };
                    break;
                default:
                    break;
            }
            setPreviewAnnotation(preview);
        },
        [
            activeTool,
            activeColor,
            strokeWidth,
            fillShape,
            fillOpacity,
            getCanvasPoint,
            selectedAnnotationId,
            setAnnotations,
        ],
    );

    const handlePointerUp = useCallback(
        (e: React.PointerEvent<HTMLCanvasElement>) => {
            if (!isDrawing.current) return;
            e.currentTarget.releasePointerCapture(e.pointerId);
            isDrawing.current = false;
            const pt = getCanvasPoint(e);
            const start = drawStart.current;
            setPreviewAnnotation(null);

            if (activeTool === 'select') {
                if (
                    draggedAnnotationInitial.current &&
                    (Math.abs(pt.x - start.x) > 1 || Math.abs(pt.y - start.y) > 1)
                ) {
                    pushHistory(annotations);
                }
                draggedAnnotationInitial.current = null;
                return;
            }

            let newAnn: Annotation | null = null;

            switch (activeTool) {
                case 'arrow': {
                    const dx = pt.x - start.x;
                    const dy = pt.y - start.y;
                    if (Math.hypot(dx, dy) < 5) break;
                    newAnn = { id: nextId(), type: 'arrow', color: activeColor, strokeWidth, start, end: pt };
                    break;
                }
                case 'rectangle': {
                    const w = Math.abs(pt.x - start.x);
                    const h = Math.abs(pt.y - start.y);
                    if (w < 4 || h < 4) break;
                    newAnn = {
                        id: nextId(),
                        type: 'rectangle',
                        color: activeColor,
                        strokeWidth,
                        start,
                        end: pt,
                        fill: fillShape,
                        fillOpacity,
                    };
                    break;
                }
                case 'ellipse': {
                    const rx = Math.abs(pt.x - start.x) / 2;
                    const ry = Math.abs(pt.y - start.y) / 2;
                    if (rx < 4 || ry < 4) break;
                    const cx = (start.x + pt.x) / 2;
                    const cy = (start.y + pt.y) / 2;
                    newAnn = {
                        id: nextId(),
                        type: 'ellipse',
                        color: activeColor,
                        strokeWidth,
                        center: { x: cx, y: cy },
                        radiusX: rx,
                        radiusY: ry,
                        fill: fillShape,
                        fillOpacity,
                    };
                    break;
                }
                case 'line': {
                    const dx = pt.x - start.x;
                    const dy = pt.y - start.y;
                    if (Math.hypot(dx, dy) < 5) break;
                    newAnn = { id: nextId(), type: 'line', color: activeColor, strokeWidth, start, end: pt };
                    break;
                }
                case 'freehand': {
                    if (currentFreehand.current.length < 2) break;
                    newAnn = {
                        id: nextId(),
                        type: 'freehand',
                        color: activeColor,
                        strokeWidth,
                        points: [...currentFreehand.current],
                    };
                    currentFreehand.current = [];
                    break;
                }
                case 'sensor': {
                    const w = Math.abs(pt.x - start.x);
                    const h = Math.abs(pt.y - start.y);
                    if (w < 4 || h < 4) break;
                    newAnn = { id: nextId(), type: 'sensor', color: activeColor, strokeWidth, start, end: pt };
                    break;
                }
                default:
                    break;
            }

            if (newAnn) {
                pushHistory([...annotations, newAnn]);
            }
        },
        [
            activeTool,
            activeColor,
            strokeWidth,
            fillShape,
            fillOpacity,
            getCanvasPoint,
            nextId,
            pushHistory,
            annotations,
        ],
    );

    const handlePointerCancel = useCallback(() => {
        isDrawing.current = false;
        currentFreehand.current = [];
        setPreviewAnnotation(null);
        const initial = draggedAnnotationInitial.current;
        if (initial) {
            // Undo an interrupted move
            setAnnotations((prev) => prev.map((a) => (a.id === initial.id ? initial : a)));
            draggedAnnotationInitial.current = null;
        }
    }, [setAnnotations]);

    // Text submission
    const handleTextSubmit = useCallback(
        (text: string) => {
            if (!textInput) return;
            const ann: TextAnnotation = {
                id: nextId(),
                type: 'text',
                color: activeColor,
                strokeWidth,
                position: { x: textInput.canvasX, y: textInput.canvasY + fontSize },
                text,
                fontSize,
                fontFamily: 'sans-serif',
            };
            pushHistory([...annotations, ann]);
            setTextInput(null);
        },
        [textInput, activeColor, strokeWidth, fontSize, nextId, pushHistory, annotations],
    );

    // ─────────────────────────────────────────────────────────────────────────
    // Clear all
    // ─────────────────────────────────────────────────────────────────────────

    const clearAll = useCallback(() => {
        pushHistory([]);
    }, [pushHistory]);

    const resetImage = useCallback(() => {
        setImageSrc(null);
        setSelectedAnnotationId(null);
        setTextInput(null);
        setImageEl(null);
        resetHistory();
        setPreviewAnnotation(null);
        setZoom(1);
    }, [resetHistory]);

    const handleDownload = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        // Render once without the selection outline so it does not end up in the file
        renderCanvas(annotations, null, null);
        canvas.toBlob((blob) => {
            renderCanvas(annotations, previewAnnotation, selectedAnnotationId);
            if (!blob) {
                toast.error('Could not export the image.');
                return;
            }
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = `${fileName}-annotated.png`;
            link.href = url;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast.success('Annotated image downloaded');
        }, 'image/png');
    }, [renderCanvas, annotations, previewAnnotation, selectedAnnotationId, fileName]);

    // ─────────────────────────────────────────────────────────────────────────
    // Cursor
    // ─────────────────────────────────────────────────────────────────────────

    const cursor = TOOLS.find((t) => t.id === activeTool)?.cursor ?? 'crosshair';

    const selectTool = (tool: AnnotationTool) => {
        setActiveTool(tool);
        setTextInput(null);
        setSelectedAnnotationId(null);
    };

    const cancelText = () => setTextInput(null);
    const zoomIn = () => setZoom((z) => Math.min(z + 0.25, 4));
    const zoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.25));

    return {
        imageSrc,
        fileName,
        annotations,
        canUndo,
        canRedo,
        undo,
        redo,
        activeTool,
        selectTool,
        activeColor,
        setActiveColor,
        strokeWidth,
        setStrokeWidth,
        fontSize,
        setFontSize,
        fillShape,
        setFillShape,
        fillOpacity,
        setFillOpacity,
        zoom,
        zoomIn,
        zoomOut,
        textInput,
        cancelText,
        handleTextSubmit,
        canvasRef,
        containerRef,
        cursor,
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handlePointerCancel,
        clearAll,
        resetImage,
        handleDownload,
        getRootProps,
        getInputProps,
        isDragActive,
        handleFile,
    };
}
