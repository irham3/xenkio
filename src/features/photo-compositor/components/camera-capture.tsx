'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowsClockwise, Camera, X } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

interface CameraCaptureProps {
    /** The scene with the first person, used as the background and cut out for the guide. */
    onFirst: (file: File) => void;
    /** The first person cut out of the first photo, once it is ready. */
    outline: ImageBitmap | null;
    /** Whether a cutout model is saved, so the outline can be made. */
    modelSaved: boolean;
    /** The second person, taken with the first photo as a guide; it lines up with the first photo's frame. */
    onSecond: (file: File) => void;
    onClose: () => void;
}

type Facing = 'environment' | 'user';

const DEFAULT_GUIDE = 0.4;
const JPEG_QUALITY = 0.92;

function cameraError(error: unknown) {
    const name = error instanceof DOMException ? error.name : '';
    if (name === 'NotAllowedError') return 'Camera access was blocked. Allow it in the browser and try again.';
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device.';
    if (name === 'NotReadableError') return 'The camera is busy in another app. Close it and try again.';
    if (!navigator.mediaDevices?.getUserMedia) return 'This browser cannot open the camera here (it needs HTTPS).';
    return 'The camera could not start. Try again.';
}

/** Draws the first photo faintly, and the first person's shape over it, as the guide for the second photo. */
function drawGuide(canvas: HTMLCanvasElement, photo: ImageBitmap, person: ImageBitmap | null, strength: number) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = strength;
    ctx.drawImage(photo, 0, 0, width, height);
    if (!person) return;

    // The person's shape, filled light and edged with a glow, so the second person can stand beside it.
    const shape = document.createElement('canvas');
    shape.width = width;
    shape.height = height;
    const shapeCtx = shape.getContext('2d');
    if (!shapeCtx) return;
    shapeCtx.drawImage(person, 0, 0, width, height);
    shapeCtx.globalCompositeOperation = 'source-in';
    shapeCtx.fillStyle = '#fff';
    shapeCtx.fillRect(0, 0, width, height);
    ctx.globalAlpha = Math.min(1, 0.35 + strength);
    ctx.shadowColor = '#3b82f6';
    ctx.shadowBlur = Math.max(6, width * 0.01);
    ctx.drawImage(shape, 0, 0);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
}

export function CameraCapture({ onFirst, outline, modelSaved, onSecond, onClose }: CameraCaptureProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const guideRef = useRef<HTMLCanvasElement>(null);
    const guideLabel = useId();
    const [facing, setFacing] = useState<Facing>('environment');
    const [attempt, setAttempt] = useState(0);
    const [size, setSize] = useState<{ width: number; height: number } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [first, setFirst] = useState<ImageBitmap | null>(null);
    const [strength, setStrength] = useState(DEFAULT_GUIDE);
    const [taking, setTaking] = useState(false);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        let stream: MediaStream | null = null;
        let live = true;
        const open = navigator.mediaDevices?.getUserMedia
            ? navigator.mediaDevices.getUserMedia({
                  audio: false,
                  video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
              })
            : Promise.reject(new Error('No camera API'));
        open.then(async (opened) => {
            stream = opened;
            if (!live) return opened.getTracks().forEach((track) => track.stop());
            video.srcObject = opened;
            await video.play();
            if (live) setSize({ width: video.videoWidth, height: video.videoHeight });
        }).catch((reason: unknown) => live && setError(cameraError(reason)));
        return () => {
            live = false;
            stream?.getTracks().forEach((track) => track.stop());
            video.srcObject = null;
        };
    }, [facing, attempt]);

    useEffect(() => () => first?.close(), [first]);

    useEffect(() => {
        const canvas = guideRef.current;
        if (!canvas || !size || !first) return;
        canvas.width = size.width;
        canvas.height = size.height;
        drawGuide(canvas, first, outline, strength);
    }, [size, first, outline, strength]);

    const take = async () => {
        const video = videoRef.current;
        if (!video || !size) return;
        setTaking(true);
        try {
            const canvas = document.createElement('canvas');
            canvas.width = size.width;
            canvas.height = size.height;
            canvas.getContext('2d')?.drawImage(video, 0, 0, size.width, size.height);
            const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
            );
            if (!blob) throw new Error('The photo could not be saved.');
            const file = new File([blob], first ? 'camera-person-2.jpg' : 'camera-person-1.jpg', {
                type: 'image/jpeg',
            });
            if (first) {
                onSecond(file);
                onClose();
            } else {
                onFirst(file);
                setFirst(await createImageBitmap(file));
            }
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'The photo could not be saved.');
        } finally {
            setTaking(false);
        }
    };

    const restart = () => {
        setError(null);
        setSize(null);
        setAttempt((n) => n + 1);
    };

    const instruction = first
        ? 'Photo 2: swap places with whoever held the camera. Line up with the faint first photo and stand beside the outline.'
        : 'Photo 1: the first person in the scene. Leave room beside them for the second.';

    return (
        <div className="space-y-3">
            <p className="text-sm text-ink" role="status" aria-live="polite">
                {error ?? instruction}
            </p>
            <div
                className="relative mx-auto max-h-[55svh] overflow-hidden rounded-lg bg-black"
                style={size ? { aspectRatio: `${size.width} / ${size.height}` } : { aspectRatio: '16 / 9' }}
            >
                <video ref={videoRef} playsInline muted className="absolute inset-0 size-full object-contain" />
                {first && (
                    <canvas
                        ref={guideRef}
                        aria-hidden
                        className="pointer-events-none absolute inset-0 size-full object-contain"
                    />
                )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                {error ? (
                    <Button onClick={restart}>Try again</Button>
                ) : (
                    <Button className="h-12 px-8" disabled={!size || taking} onClick={() => void take()}>
                        <Camera weight="bold" aria-hidden />
                        {first ? 'Take photo 2' : 'Take photo 1'}
                    </Button>
                )}
                <Button
                    variant="outline"
                    onClick={() => {
                        setSize(null);
                        setFacing((current) => (current === 'environment' ? 'user' : 'environment'));
                    }}
                >
                    <ArrowsClockwise weight="bold" aria-hidden />
                    Switch camera
                </Button>
                <Button variant="outline" onClick={onClose}>
                    <X weight="bold" aria-hidden />
                    Close camera
                </Button>
            </div>
            {first && (
                <div className="space-y-1">
                    <span id={guideLabel} className="text-sm font-medium text-ink">
                        Guide
                    </span>
                    <Slider
                        aria-labelledby={guideLabel}
                        className="py-3"
                        min={0.1}
                        max={0.8}
                        step={0.05}
                        value={[strength]}
                        onValueChange={([next]) => setStrength(next)}
                    />
                    {!outline && (
                        <p className="text-sm text-gray-600">
                            {modelSaved
                                ? 'Finding the first person’s outline…'
                                : 'Download a cutout model below to see the first person’s outline.'}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
