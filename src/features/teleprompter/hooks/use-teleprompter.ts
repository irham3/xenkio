'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useStoredValue } from '@/features/timer/lib/stored-value';
import { useWakeLock } from '@/features/timer/lib/use-wake-lock';
import type { TeleprompterConfig, TeleprompterState, TeleprompterMode } from '../types';
import { configStore } from '../lib/storage';
import { advanceScroll, splitIntoSegments } from '../lib/teleprompter-utils';

const COUNTDOWN_SECONDS = 3;
const IDLE_STATE: TeleprompterState = {
    isPlaying: false,
    currentSegmentIndex: 0,
    segments: [],
    countdown: null,
};

export function useTeleprompter() {
    const config = useStoredValue(configStore);
    const [mode, setMode] = useState<TeleprompterMode>('setup');
    const [state, setState] = useState<TeleprompterState>(IDLE_STATE);
    const scrollRef = useRef<HTMLDivElement | null>(null);

    useWakeLock(mode !== 'setup');

    const updateConfig = useCallback((partial: Partial<TeleprompterConfig>) => {
        configStore.write((previous) => ({ ...previous, ...partial }));
    }, []);

    const startTeleprompter = useCallback(() => {
        setState(IDLE_STATE);
        setMode('teleprompter');
    }, []);

    const startReading = useCallback(() => {
        const { script, segmentType } = configStore.read();
        setState({ ...IDLE_STATE, segments: splitIntoSegments(script, segmentType) });
        setMode('reading');
    }, []);

    const backToSetup = useCallback(() => {
        setState(IDLE_STATE);
        setMode('setup');
    }, []);

    const pause = useCallback(() => {
        setState((prev) =>
            prev.isPlaying || prev.countdown !== null ? { ...prev, isPlaying: false, countdown: null } : prev,
        );
    }, []);

    const isActive = state.isPlaying || state.countdown !== null;

    const togglePlay = useCallback(() => {
        if (isActive) {
            pause();
            return;
        }
        const el = scrollRef.current;
        if (!el) return;
        if (el.scrollTop >= el.scrollHeight - el.clientHeight - 1) el.scrollTop = 0;
        // Count down only at the very beginning; resume immediately anywhere else.
        const atStart = el.scrollTop <= 5;
        setState((prev) => ({ ...prev, isPlaying: !atStart, countdown: atStart ? COUNTDOWN_SECONDS : null }));
    }, [isActive, pause]);

    useEffect(() => {
        if (state.countdown === null) return;
        const timer = setTimeout(() => {
            setState((prev) => {
                if (prev.countdown === null) return prev;
                return prev.countdown > 1
                    ? { ...prev, countdown: prev.countdown - 1 }
                    : { ...prev, countdown: null, isPlaying: true };
            });
        }, 1000);
        return () => clearTimeout(timer);
    }, [state.countdown]);

    const resetScroll = useCallback(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        pause();
    }, [pause]);

    // Scrolls by elapsed time, so the speed is the same on any refresh rate.
    useEffect(() => {
        const el = scrollRef.current;
        if (mode !== 'teleprompter' || !state.isPlaying || !el) return;
        // Tracked as a float because `scrollTop` is rounded by some browsers.
        let position = el.scrollTop;
        let written = el.scrollTop;
        let lastFrame: number | null = null;
        let frame = 0;

        const animate = (timestamp: number) => {
            // Someone else moved the text (scrollbar, keys): hand control back.
            if (Math.abs(el.scrollTop - written) > 2) {
                pause();
                return;
            }
            const max = el.scrollHeight - el.clientHeight;
            position = advanceScroll(position, config.scrollSpeed, timestamp - (lastFrame ?? timestamp), max);
            lastFrame = timestamp;
            el.scrollTop = position;
            written = el.scrollTop;
            if (position >= max) {
                pause();
                return;
            }
            frame = requestAnimationFrame(animate);
        };

        frame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frame);
        // A new font size or line spacing moves the text, so the loop restarts from where it is.
    }, [mode, state.isPlaying, config.scrollSpeed, config.fontSize, config.lineSpacing, pause]);

    const goNext = useCallback(() => {
        setState((prev) => ({
            ...prev,
            currentSegmentIndex: Math.min(prev.currentSegmentIndex + 1, Math.max(0, prev.segments.length - 1)),
        }));
    }, []);

    const goPrev = useCallback(() => {
        setState((prev) => ({ ...prev, currentSegmentIndex: Math.max(prev.currentSegmentIndex - 1, 0) }));
    }, []);

    return {
        config,
        mode,
        state,
        scrollRef,
        updateConfig,
        startTeleprompter,
        startReading,
        backToSetup,
        togglePlay,
        pause,
        resetScroll,
        goNext,
        goPrev,
    };
}
