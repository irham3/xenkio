import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, PointerEvent } from 'react';
import { toast } from 'sonner';
import { MEASUREMENT_COLORS, ZOOM_MIN, distanceBetween, formatPixels, parseDistance } from '../lib/measurement';
import type {
    CalibrationReference,
    CalibrationUnit,
    ImageInfo,
    Measurement,
    MeasurementMode,
    Point,
} from '../lib/measurement';
import { useExportImage } from './use-export-image';
import { useRenderedItems } from './use-rendered-items';
import type { Draft } from './use-rendered-items';
import { useScreenCapture } from './use-screen-capture';

export function useScreenRuler() {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);

    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
    const [mode, setMode] = useState<MeasurementMode>('line');
    const [zoom, setZoom] = useState(1);
    const [measurements, setMeasurements] = useState<Measurement[]>([]);
    // A draft exists exactly while a measurement is being drawn.
    const [draft, setDraft] = useState<Draft | null>(null);
    const [cursorPoint, setCursorPoint] = useState<Point | null>(null);
    const [calibrationReference, setCalibrationReference] = useState<CalibrationReference | null>(null);
    const [knownDistance, setKnownDistance] = useState('10');
    const [unit, setUnit] = useState<CalibrationUnit>('cm');

    const distance = parseDistance(knownDistance);
    const unitPerPixel = calibrationReference && distance !== null ? distance / calibrationReference.pixels : null;

    const displayWidth = imageInfo ? imageInfo.width * zoom : 0;
    const displayHeight = imageInfo ? imageInfo.height * zoom : 0;

    const loadImageSource = useCallback((source: string, name: string) => {
        const image = new window.Image();
        image.onload = () => {
            setImageSrc(source);
            setImageInfo({
                name,
                width: image.naturalWidth,
                height: image.naturalHeight,
            });
            setMeasurements([]);
            setCalibrationReference(null);
            setDraft(null);
            setCursorPoint(null);
            setMode('line');
            // Wide captures start scaled down so they fit the workspace.
            setZoom(Math.max(ZOOM_MIN, Math.min(1, Number((900 / image.naturalWidth).toFixed(2)))));
        };
        image.onerror = () => {
            toast.error('Unable to load that image');
        };
        image.src = source;
    }, []);

    const loadFile = useCallback(
        (file: File) => {
            if (!file.type.startsWith('image/')) {
                toast.error('Please choose an image file');
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                if (typeof reader.result === 'string') {
                    loadImageSource(reader.result, file.name);
                }
            };
            reader.onerror = () => toast.error('Unable to read that image');
            reader.readAsDataURL(file);
        },
        [loadImageSource],
    );

    const handleFileChange = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            if (file) {
                loadFile(file);
            }
            event.target.value = '';
        },
        [loadFile],
    );

    const { isCapturing, captureScreen } = useScreenCapture(loadImageSource);

    useEffect(() => {
        const handlePaste = (event: ClipboardEvent) => {
            const file = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith('image/'));

            if (file) {
                event.preventDefault();
                loadFile(file);
                toast.success('Image pasted');
            }
        };

        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [loadFile]);

    const getPointFromEvent = useCallback(
        (event: PointerEvent<HTMLDivElement>): Point | null => {
            if (!stageRef.current || !imageInfo) return null;

            const rect = stageRef.current.getBoundingClientRect();
            const x = (event.clientX - rect.left) / zoom;
            const y = (event.clientY - rect.top) / zoom;

            return {
                x: Math.max(0, Math.min(imageInfo.width, x)),
                y: Math.max(0, Math.min(imageInfo.height, y)),
            };
        },
        [imageInfo, zoom],
    );

    const handlePointerDown = useCallback(
        (event: PointerEvent<HTMLDivElement>) => {
            if (event.button !== 0 || !event.isPrimary) return;
            const point = getPointFromEvent(event);
            if (!point) return;

            event.currentTarget.setPointerCapture(event.pointerId);
            const color = MEASUREMENT_COLORS[measurements.length % MEASUREMENT_COLORS.length];
            setDraft({
                shape: mode,
                start: point,
                end: point,
                color: mode === 'calibrate' ? '#F97316' : color,
            });
        },
        [getPointFromEvent, measurements.length, mode],
    );

    const handlePointerMove = useCallback(
        (event: PointerEvent<HTMLDivElement>) => {
            if (!event.isPrimary) return;
            const point = getPointFromEvent(event);
            setCursorPoint(point);

            if (!point) return;
            setDraft((current) => (current ? { ...current, end: point } : null));
        },
        [getPointFromEvent],
    );

    const handlePointerLeave = useCallback(() => {
        if (!draft) {
            setCursorPoint(null);
        }
    }, [draft]);

    const handlePointerUp = useCallback(
        (event: PointerEvent<HTMLDivElement>) => {
            if (!event.isPrimary || !draft) return;
            setDraft(null);

            const { shape, start, color } = draft;
            const end = getPointFromEvent(event) ?? draft.end;
            const pixels = distanceBetween(start, end);
            if (pixels < 3) return;

            if (shape === 'calibrate') {
                setCalibrationReference({ start, end, pixels });
                toast.success(`Calibration reference set to ${formatPixels(pixels)}`);
                return;
            }

            setMeasurements((items) => [
                ...items,
                { id: (items[items.length - 1]?.id ?? 0) + 1, shape, start, end, color },
            ]);
        },
        [draft, getPointFromEvent],
    );

    const handlePointerCancel = useCallback(() => {
        setDraft(null);
    }, []);

    const removeMeasurement = useCallback((id: number) => {
        setMeasurements((items) => items.filter((item) => item.id !== id));
    }, []);

    const clearMeasurements = useCallback(() => {
        setMeasurements([]);
    }, []);

    const resetWorkspace = useCallback(() => {
        setImageSrc(null);
        setImageInfo(null);
        setMeasurements([]);
        setCalibrationReference(null);
        setDraft(null);
        setCursorPoint(null);
        setZoom(1);
    }, []);

    const exportImage = useExportImage(imageRef, imageInfo, measurements, unitPerPixel, unit);
    const renderedItems = useRenderedItems(
        measurements,
        calibrationReference,
        draft,
        knownDistance,
        unit,
        unitPerPixel,
    );

    const handleDrop = (event: DragEvent) => {
        // Without this the browser opens the dropped file and the workspace is lost.
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) loadFile(file);
    };

    return {
        fileInputRef,
        imageRef,
        stageRef,
        imageSrc,
        imageInfo,
        mode,
        setMode,
        zoom,
        setZoom,
        measurements,
        cursorPoint,
        calibrationReference,
        knownDistance,
        setKnownDistance,
        unit,
        setUnit,
        isCapturing,
        distance,
        unitPerPixel,
        displayWidth,
        displayHeight,
        renderedItems,
        handleFileChange,
        captureScreen,
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handlePointerCancel,
        handlePointerLeave,
        removeMeasurement,
        clearMeasurements,
        resetWorkspace,
        exportImage,
        handleDrop,
    };
}
