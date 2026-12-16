'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { DetectedFace, AnonymizationMode, ApplyMode, FaceAnonymizerStatus } from '../types';
import { toast } from 'sonner';
import { loadFaceDetector, detectFaces } from '../lib/face-detection';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { applyAnonymization, renderToBlob, type FaceRegion } from '../lib/anonymizer';
import {
    DEFAULT_BLUR_INTENSITY,
    DEFAULT_PIXELATE_INTENSITY,
    FACE_PADDING_RATIO,
    MAX_DISPLAY_WIDTH,
    MAX_DISPLAY_HEIGHT,
} from '../constants';
import { useLeaveGuard } from '@/lib/leave-guard';

export function useFaceAnonymizer() {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
    const [naturalDimensions, setNaturalDimensions] = useState<{ width: number; height: number } | null>(null);
    const [faces, setFaces] = useState<DetectedFace[]>([]);
    const [mode, setMode] = useState<AnonymizationMode>('blur');
    const [applyTo, setApplyTo] = useState<ApplyMode>('all');
    const [intensity, setIntensity] = useState(DEFAULT_BLUR_INTENSITY);
    const [status, setStatus] = useState<FaceAnonymizerStatus>({
        isModelLoading: false,
        isDetecting: false,
        modelReady: false,
        error: null,
    });
    useLeaveGuard(status.isDetecting);
    const modelSaved = useDownloaded('face');
    const [pendingImage, setPendingImage] = useState<HTMLImageElement | null>(null);
    const detectedRef = useRef<HTMLImageElement | null>(null);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const imageElRef = useRef<HTMLImageElement | null>(null);
    const imageUrlRef = useRef<string | null>(null);

    useEffect(
        () => () => {
            if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
        },
        [],
    );

    const runDetection = useCallback(async (imgEl: HTMLImageElement) => {
        setStatus((s) => ({ ...s, isDetecting: true, isModelLoading: !s.modelReady, error: null }));

        try {
            await loadFaceDetector();
            setStatus((s) => ({ ...s, isModelLoading: false, modelReady: true }));
            const rawFaces = await detectFaces(imgEl, imgEl.naturalWidth, imgEl.naturalHeight);
            // A newer image replaced this one while detection was running.
            if (imageElRef.current !== imgEl) return;

            const detected: DetectedFace[] = rawFaces.map((f) => {
                const x1 = f.topLeft[0];
                const y1 = f.topLeft[1];
                const x2 = f.bottomRight[0];
                const y2 = f.bottomRight[1];
                const w = x2 - x1;
                const h = y2 - y1;
                const padX = w * FACE_PADDING_RATIO;
                const padY = h * FACE_PADDING_RATIO;

                const topLeft: [number, number] = [Math.max(0, x1 - padX), Math.max(0, y1 - padY)];
                const bottomRight: [number, number] = [
                    Math.min(imgEl.naturalWidth, x2 + padX),
                    Math.min(imgEl.naturalHeight, y2 + padY),
                ];
                return { id: crypto.randomUUID(), topLeft, bottomRight, probability: f.probability, selected: true };
            });

            // Boxes drawn by hand before the detector ran stay.
            setFaces((manual) => [...detected, ...manual]);
            setStatus((s) => ({ ...s, isDetecting: false }));
            if (detected.length === 0) toast.info('No faces found in this image');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Face detection failed';
            setStatus((s) => ({ ...s, isDetecting: false, isModelLoading: false, error: msg }));
            toast.error('Face detection failed', { description: msg });
        }
    }, []);

    // Detection waits for the downloaded model. Until then the image is open and boxes can be drawn by hand.
    useEffect(() => {
        if (!modelSaved) return;
        const detect = () => {
            if (!pendingImage || detectedRef.current === pendingImage) return;
            detectedRef.current = pendingImage;
            void runDetection(pendingImage);
        };
        // A failed start is reported by runDetection, which tries again.
        loadFaceDetector().then(() => {
            setStatus((s) => ({ ...s, modelReady: true }));
            detect();
        }, detect);
    }, [modelSaved, pendingImage, runDetection]);

    // Draw on canvas whenever relevant state changes
    useEffect(() => {
        const canvas = canvasRef.current;
        const imgEl = imageElRef.current;
        if (!canvas || !imgEl || !imageDimensions) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const activeFaces: FaceRegion[] = faces
            .filter((f) => applyTo === 'all' || f.selected)
            .map((f) => ({
                x: f.topLeft[0],
                y: f.topLeft[1],
                width: f.bottomRight[0] - f.topLeft[0],
                height: f.bottomRight[1] - f.topLeft[1],
            }));

        const size = { width: imgEl.naturalWidth, height: imgEl.naturalHeight };
        const { width, height } = imageDimensions;
        applyAnonymization(ctx, imgEl, size, activeFaces, mode, intensity, width, height);
    }, [faces, mode, applyTo, intensity, imageDimensions]);

    const handleImageUpload = useCallback(async (file: File) => {
        if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);

        const url = URL.createObjectURL(file);
        imageUrlRef.current = url;
        setImageFile(file);
        setImageUrl(url);
        setFaces([]);

        const img = new Image();
        try {
            img.src = url;
            await img.decode();
        } catch {
            toast.error('This image could not be opened');
            return;
        }
        if (imageUrlRef.current !== url) return;
        imageElRef.current = img;

        // Scale to fit within display constraints
        const ratio = Math.min(MAX_DISPLAY_WIDTH / img.naturalWidth, MAX_DISPLAY_HEIGHT / img.naturalHeight, 1);
        setImageDimensions({
            width: Math.round(img.naturalWidth * ratio),
            height: Math.round(img.naturalHeight * ratio),
        });
        setNaturalDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        setPendingImage(img);
    }, []);

    const toggleFaceSelection = useCallback((id: string) => {
        setFaces((prev) => prev.map((f) => (f.id === id ? { ...f, selected: !f.selected } : f)));
    }, []);

    const handleModeChange = useCallback((newMode: AnonymizationMode) => {
        setMode(newMode);
        setIntensity(newMode === 'blur' ? DEFAULT_BLUR_INTENSITY : DEFAULT_PIXELATE_INTENSITY);
    }, []);

    const handleDownload = useCallback(async () => {
        const imgEl = imageElRef.current;
        if (!imgEl || !imageFile) return;

        const activeFaces: FaceRegion[] = faces
            .filter((f) => applyTo === 'all' || f.selected)
            .map((f) => ({
                x: f.topLeft[0],
                y: f.topLeft[1],
                width: f.bottomRight[0] - f.topLeft[0],
                height: f.bottomRight[1] - f.topLeft[1],
            }));

        try {
            const blob = await renderToBlob(imgEl, activeFaces, mode, intensity);
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const baseName = imageFile.name.replace(/\.[^/.]+$/, '');
            link.download = `${baseName}-anonymized.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Download failed';
            toast.error('Download failed', { description: msg });
        }
    }, [faces, applyTo, mode, intensity, imageFile]);

    const reset = useCallback(() => {
        if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
        imageUrlRef.current = null;
        setImageFile(null);
        setImageUrl(null);
        setImageDimensions(null);
        setNaturalDimensions(null);
        setFaces([]);
        imageElRef.current = null;
        setPendingImage(null);
    }, []);

    /** Adds a region the detector missed, in natural-image pixels. */
    const addManualFace = useCallback((x: number, y: number, width: number, height: number) => {
        setFaces((prev) => [
            ...prev,
            {
                id: crypto.randomUUID(),
                topLeft: [x, y],
                bottomRight: [x + width, y + height],
                probability: 1,
                selected: true,
            },
        ]);
    }, []);

    const selectAllFaces = useCallback(() => {
        setFaces((prev) => prev.map((f) => ({ ...f, selected: true })));
    }, []);

    const deselectAllFaces = useCallback(() => {
        setFaces((prev) => prev.map((f) => ({ ...f, selected: false })));
    }, []);

    return {
        imageFile,
        imageUrl,
        imageDimensions,
        naturalDimensions,
        faces,
        mode,
        applyTo,
        intensity,
        status,
        modelSaved,
        canvasRef,
        handleImageUpload,
        toggleFaceSelection,
        addManualFace,
        selectAllFaces,
        deselectAllFaces,
        handleModeChange,
        setApplyTo,
        setIntensity,
        handleDownload,
        reset,
    };
}
