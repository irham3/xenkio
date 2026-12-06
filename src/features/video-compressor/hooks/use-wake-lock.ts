import { useEffect } from 'react';

/** Keeps the screen on while `active`, so a phone does not lock and pause the encode. Does nothing where unsupported. */
export function useWakeLock(active: boolean) {
    useEffect(() => {
        if (!active || !('wakeLock' in navigator)) return;

        let lock: WakeLockSentinel | null = null;
        let stopped = false;

        const request = async () => {
            try {
                const next = await navigator.wakeLock.request('screen');
                if (stopped) void next.release();
                else lock = next;
            } catch {
                // Refused (low battery, hidden tab): the encode still runs
            }
        };

        // The browser drops the lock when the tab is hidden; take it again on return
        const onVisible = () => {
            if (document.visibilityState === 'visible' && (!lock || lock.released)) void request();
        };

        void request();
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            stopped = true;
            document.removeEventListener('visibilitychange', onVisible);
            void lock?.release();
        };
    }, [active]);
}
