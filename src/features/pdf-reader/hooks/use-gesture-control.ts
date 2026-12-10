'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { startGestureSession } from '../lib/gesture-session';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import type { GestureDirection, GesturePhase } from '../types';

const FEEDBACK_MS = 400;

interface UseGestureControlReturn {
    isActive: boolean;
    isHandDetected: boolean;
    lowLightWarning: boolean;
    isModelLoading: boolean;
    /** Gestures were asked for before the hand model is downloaded. */
    needsDownload: boolean;
    gestureDirection: GestureDirection;
    error: string | null;
    videoRef: React.RefObject<HTMLVideoElement | null>;
    toggleGesture: () => void;
    stopGesture: () => void;
}

export function useGestureControl(onNext: () => void, onPrev: () => void): UseGestureControlReturn {
    const [phase, setPhase] = useState<GesturePhase>('off');
    const [isHandDetected, setIsHandDetected] = useState(false);
    const [lowLightWarning, setLowLightWarning] = useState(false);
    const [gestureDirection, setGestureDirection] = useState<GestureDirection>('none');
    const [error, setError] = useState<string | null>(null);
    const handSaved = useDownloaded('hand');
    const [askedForModel, setAskedForModel] = useState(false);

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const onNextRef = useRef(onNext);
    const onPrevRef = useRef(onPrev);

    useEffect(() => {
        onNextRef.current = onNext;
        onPrevRef.current = onPrev;
    }, [onNext, onPrev]);

    const stopGesture = useCallback(() => {
        setPhase('off');
        setIsHandDetected(false);
        setLowLightWarning(false);
        setGestureDirection('none');
    }, []);

    const isEnabled = phase !== 'off';

    // The effect owns the camera and model, so disabling and unmounting release both.
    useEffect(() => {
        const video = videoRef.current;
        if (!isEnabled || !video) return;

        return startGestureSession(video, {
            onReady: () => setPhase('active'),
            onHand: (isDetected, isLongLost) => {
                setIsHandDetected(isDetected);
                setLowLightWarning(isLongLost);
            },
            onSwipe: (direction) => {
                setGestureDirection(direction);
                if (direction === 'next') onNextRef.current();
                else onPrevRef.current();
            },
            onError: (message) => {
                setError(message);
                stopGesture();
            },
        });
    }, [isEnabled, stopGesture]);

    useEffect(() => {
        if (gestureDirection === 'none') return;
        const timer = setTimeout(() => setGestureDirection('none'), FEEDBACK_MS);
        return () => clearTimeout(timer);
    }, [gestureDirection]);

    const toggleGesture = useCallback(() => {
        if (isEnabled) {
            stopGesture();
        } else if (!handSaved) {
            setAskedForModel((asked) => !asked);
        } else {
            setError(null);
            setPhase('loading');
        }
    }, [isEnabled, handSaved, stopGesture]);

    return {
        needsDownload: askedForModel && !handSaved,
        isActive: phase === 'active',
        isHandDetected,
        lowLightWarning,
        isModelLoading: phase === 'loading',
        gestureDirection,
        error,
        videoRef,
        toggleGesture,
        stopGesture,
    };
}
