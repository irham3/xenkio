'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import { createStoredValue, useStoredValue } from '@/features/timer/lib/stored-value';
import type { RunningTextConfig } from '../types';
import { configFromQuery, configToQuery, DEFAULT_CONFIG, parseConfig } from '../lib/config';
import { hasFlashing } from '../lib/motion';

const configStore = createStoredValue('xenkio-running-text-v1', DEFAULT_CONFIG, parseConfig);
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeToMotionPreference(onChange: () => void) {
    const query = window.matchMedia(REDUCED_MOTION);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}

export function useRunningText() {
    const searchParams = useSearchParams();
    const config = useStoredValue(configStore);
    const prefersReducedMotion = useSyncExternalStore(
        subscribeToMotionPreference,
        () => window.matchMedia(REDUCED_MOTION).matches,
        () => false,
    );
    /** null follows the motion preference; the play button overrides it. */
    const [playChoice, setPlayChoice] = useState<boolean | null>(null);
    // Saved or shared settings never start flashing on their own.
    const [flashAllowed, setFlashAllowed] = useState(false);
    const isPlaying = playChoice ?? !prefersReducedMotion;

    // A shared link replaces the saved settings, then the URL is cleaned without a reload.
    useEffect(() => {
        if (!searchParams.toString()) return;
        const shared = configFromQuery(searchParams);
        configStore.write(() => shared);
        window.history.replaceState({}, '', window.location.pathname);
    }, [searchParams]);

    const updateConfig = useCallback((updates: Partial<RunningTextConfig>) => {
        if ('strobeMode' in updates || 'blinkMode' in updates || 'splitSwap' in updates) {
            setFlashAllowed(true);
        }
        configStore.write((previous) => ({ ...previous, ...updates }));
    }, []);

    const resetConfig = useCallback(() => {
        configStore.write(() => DEFAULT_CONFIG);
    }, []);

    const getShareUrl = useCallback(
        () => `${window.location.origin}${window.location.pathname}?${configToQuery(configStore.read())}`,
        [],
    );

    const togglePlay = useCallback(() => setPlayChoice(!isPlaying), [isPlaying]);

    const allowFlashing = useCallback(() => {
        setFlashAllowed(true);
        setPlayChoice(true);
    }, []);

    return {
        config,
        updateConfig,
        resetConfig,
        getShareUrl,
        playback: {
            isPlaying,
            isFlashing: isPlaying && flashAllowed,
            needsFlashConsent: !flashAllowed && hasFlashing(config),
            togglePlay,
            allowFlashing,
        },
    };
}
