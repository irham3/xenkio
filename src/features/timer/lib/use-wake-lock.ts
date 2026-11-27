'use client';

import { useEffect } from 'react';

/** Keeps the screen on while active. The browser drops the lock when hidden, so it is re-requested. */
export function useWakeLock(active: boolean): void {
    useEffect(() => {
        if (!active || !('wakeLock' in navigator)) return;
        let sentinel: WakeLockSentinel | null = null;
        let released = false;

        const acquire = async () => {
            if (document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return;
            try {
                const lock = await navigator.wakeLock.request('screen');
                if (released) await lock.release();
                else sentinel = lock;
            } catch {
                // Refused (battery saver, policy): the screen may sleep.
            }
        };

        void acquire();
        document.addEventListener('visibilitychange', acquire);
        return () => {
            released = true;
            document.removeEventListener('visibilitychange', acquire);
            sentinel?.release().catch(() => undefined);
        };
    }, [active]);
}
