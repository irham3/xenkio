"use client"

import { useEffect, useRef, useState } from "react"
import { CameraSlash, CameraRotate, ArrowsClockwise, X, Sliders } from '@phosphor-icons/react/dist/ssr';
import { decodeFrame, getNativeQrDetector } from "../lib/qr-utils"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface QrScannerProps {
    onScan: (data: string) => void;
    onClose: () => void;
}

type FacingMode = 'environment' | 'user';
type ScannerStatus = 'loading' | 'active' | 'denied' | 'error';

const SCAN_INTERVAL_MS = 120;

function describeCameraError(err: unknown): { status: ScannerStatus; message: string | null } {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        return { status: 'denied', message: null };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
        return { status: 'error', message: 'No camera found on this device.' };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
        return { status: 'error', message: 'The camera is in use by another app or tab. Close it and try again.' };
    }
    return {
        status: 'error',
        message: err instanceof Error && err.message ? err.message : 'An unexpected error occurred while accessing the camera.',
    };
}

export function QrScanner({ onScan, onClose }: QrScannerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const onScanRef = useRef(onScan);
    const [status, setStatus] = useState<ScannerStatus>('loading');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [facingMode, setFacingMode] = useState<FacingMode>('environment');
    const [canSwitchCamera, setCanSwitchCamera] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [isPageHidden, setIsPageHidden] = useState(false);

    useEffect(() => {
        onScanRef.current = onScan;
    }, [onScan]);

    // Release the camera while the tab is in the background.
    useEffect(() => {
        const onVisibility = () => setIsPageHidden(document.hidden);
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, []);

    useEffect(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (isPageHidden || !video || !canvas) return;

        let cancelled = false;
        let stream: MediaStream | null = null;
        let rafId = 0;
        let lastScanAt = 0;
        let decoding = false;
        let detector: Awaited<ReturnType<typeof getNativeQrDetector>> = null;

        const tick = (now: number) => {
            rafId = requestAnimationFrame(tick);
            if (decoding || now - lastScanAt < SCAN_INTERVAL_MS || video.readyState < video.HAVE_ENOUGH_DATA) return;
            lastScanAt = now;
            decoding = true;
            decodeFrame(detector, video, canvas)
                .then((data) => {
                    if (data === null || cancelled) return;
                    cancelled = true;
                    cancelAnimationFrame(rafId);
                    onScanRef.current(data);
                })
                .catch(() => undefined)
                .finally(() => {
                    decoding = false;
                });
        };

        const start = async () => {
            try {
                if (!navigator.mediaDevices?.getUserMedia) {
                    throw new Error('Camera API is not supported in this browser or context (requires HTTPS).');
                }
                detector = await getNativeQrDetector();
                stream = await navigator.mediaDevices.getUserMedia({
                    audio: false,
                    video: {
                        facingMode: { ideal: facingMode },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                    },
                });
                if (cancelled) {
                    // getUserMedia resolved after unmount/restart; the cleanup already ran.
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }
                video.srcObject = stream;
                await video.play();
                if (cancelled) return;
                setStatus('active');
                rafId = requestAnimationFrame(tick);

                const devices = await navigator.mediaDevices.enumerateDevices();
                if (!cancelled) setCanSwitchCamera(devices.filter((d) => d.kind === 'videoinput').length > 1);
            } catch (err) {
                if (cancelled) return;
                console.error('Camera access error:', err);
                const { status: nextStatus, message } = describeCameraError(err);
                setStatus(nextStatus);
                setErrorMessage(message);
            }
        };
        start();

        return () => {
            cancelled = true;
            cancelAnimationFrame(rafId);
            stream?.getTracks().forEach((track) => track.stop());
            video.srcObject = null;
        };
    }, [facingMode, attempt, isPageHidden]);

    const retry = () => {
        setStatus('loading');
        setErrorMessage(null);
        setAttempt((n) => n + 1);
    };

    const switchCamera = () => {
        setStatus('loading');
        setFacingMode((mode) => (mode === 'environment' ? 'user' : 'environment'));
    };

    const showError = status === 'denied' || status === 'error';

    return (
        <div className="relative w-full max-w-lg mx-auto aspect-square overflow-hidden rounded-3xl bg-black shadow-2xl group">
            <video
                ref={videoRef}
                className={cn(
                    "w-full h-full object-cover transition-opacity duration-1000",
                    status === 'active' ? "opacity-100" : "opacity-0",
                    facingMode === 'user' && "-scale-x-100"
                )}
                aria-label="Camera preview"
                playsInline
                autoPlay
                muted
            />
            <canvas ref={canvasRef} className="hidden" />

            {showError ? (
                <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-6 text-white z-20 bg-gray-950">
                    <div className="w-20 h-20 rounded-3xl bg-red-500/10 border border-red-500/20 flex items-center justify-center animate-in zoom-in-95 duration-500">
                        <CameraSlash className="w-10 h-10 text-red-500" />
                    </div>

                    <div className="space-y-2 max-w-xs">
                        <h3 className="text-xl font-bold text-white tracking-tight">
                            {status === 'denied' ? "Camera Access Blocked" : "Camera Unavailable"}
                        </h3>
                        <p className="text-sm text-gray-400 leading-relaxed">
                            {status === 'denied'
                                ? "Camera permission was denied. Allow camera access in your browser's site settings, then try again. You can also upload or paste an image instead."
                                : errorMessage}
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 w-full max-w-[240px] pt-2">
                        <Button
                            onClick={retry}
                            className="w-full bg-primary-600 hover:bg-primary-500 text-white rounded-2xl h-12 font-semibold shadow-lg shadow-primary-900/20 transition-all cursor-pointer"
                        >
                            <Sliders className="w-4 h-4 mr-2"  weight="duotone"/>
                            Try Again
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={onClose}
                            className="w-full text-gray-400 hover:text-white hover:bg-white/5 rounded-2xl h-10 cursor-pointer"
                        >
                            <X className="w-4 h-4 mr-2"  weight="duotone"/>
                            Close Scanner
                        </Button>
                    </div>

                    <div className="pt-4 flex items-center gap-2 text-[10px] text-gray-600 font-medium uppercase tracking-widest px-4 py-2 bg-gray-900/50 rounded-full border border-gray-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-600 block"></span>
                        Requires HTTPS for Camera Access
                    </div>
                </div>
            ) : (
                <>
                    {status === 'active' && (
                        <div className="absolute inset-0 pointer-events-none z-10 animate-in fade-in duration-1000">
                            <div className="absolute inset-0 bg-black/40" />
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-white/50 rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                                <div className="absolute w-full h-1 bg-primary-500 shadow-[0_0_15px_rgba(14,165,233,0.8)] animate-scan-line z-20" />
                                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary-500 rounded-tl-lg" />
                                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary-500 rounded-tr-lg" />
                                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary-500 rounded-bl-lg" />
                                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary-500 rounded-br-lg" />
                                <div className="absolute inset-0 bg-primary-500/5 animate-pulse" />
                            </div>
                        </div>
                    )}

                    <div className="absolute top-4 right-4 z-30 flex gap-2">
                        {canSwitchCamera && (
                            <button
                                type="button"
                                onClick={switchCamera}
                                aria-label="Switch camera"
                                className="p-2.5 rounded-full bg-black/40 text-white backdrop-blur-md hover:bg-black/60 transition-all border border-white/10 cursor-pointer active:scale-95"
                            >
                                <CameraRotate className="w-5 h-5"  weight="duotone"/>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close scanner"
                            className="p-2.5 rounded-full bg-black/40 text-white backdrop-blur-md hover:bg-black/60 transition-all border border-white/10 cursor-pointer active:scale-95"
                        >
                            <X className="w-5 h-5"  weight="duotone"/>
                        </button>
                    </div>

                    {status === 'loading' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-950 z-10 transition-colors duration-500">
                            <div className="flex flex-col items-center gap-6" role="status">
                                <div className="relative">
                                    <div className="w-16 h-16 rounded-full border-4 border-primary-500/20 border-t-primary-500 animate-spin" />
                                    <ArrowsClockwise className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-primary-500"  weight="duotone"/>
                                </div>
                                <div className="space-y-1 text-center">
                                    <p className="text-white font-bold text-lg tracking-tight">Initializing Camera</p>
                                    <p className="text-gray-500 text-xs uppercase tracking-widest font-bold animate-pulse">Waiting for Permission</p>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
