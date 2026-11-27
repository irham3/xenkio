'use client';

import { useEffect, useRef } from 'react';

const TICK_MS = 250;

/**
 * Calls `onTick` while active and whenever the tab becomes visible again. Callers derive
 * time from timestamps, so late or duplicate ticks are harmless.
 */
export function useTicker(active: boolean, onTick: (now: number) => void): void {
    const onTickRef = useRef(onTick);

    useEffect(() => {
        onTickRef.current = onTick;
    });

    useEffect(() => {
        if (!active) return;
        const tick = () => onTickRef.current(Date.now());
        const interval = window.setInterval(tick, TICK_MS);
        // Hidden tabs can delay page timers by a minute; worker timers keep alarms on time.
        const url = URL.createObjectURL(
            new Blob([`setInterval(() => postMessage(0), ${TICK_MS})`], { type: 'text/javascript' }),
        );
        let worker: Worker | null = null;
        try {
            worker = new Worker(url);
            worker.onmessage = tick;
        } catch {
            // Workers blocked: the page interval above still runs.
        }
        document.addEventListener('visibilitychange', tick);

        return () => {
            window.clearInterval(interval);
            worker?.terminate();
            URL.revokeObjectURL(url);
            document.removeEventListener('visibilitychange', tick);
        };
    }, [active]);
}
