'use client';

import { useState, useMemo, useCallback, useSyncExternalStore } from 'react';
import { parseUserAgent } from '../lib/ua-parser';

// The browser's identity does not change while the page is open.
const subscribe = () => () => {};

export function useUserAgent() {
    // Empty on the server and during hydration, then the real values.
    const ownUa = useSyncExternalStore(
        subscribe,
        () => navigator.userAgent,
        () => '',
    );
    const touchPoints = useSyncExternalStore(
        subscribe,
        () => navigator.maxTouchPoints,
        () => 0,
    );
    const [customUa, setCustomUa] = useState<string | null>(null);

    const isCustomMode = customUa !== null;
    const ua = customUa ?? ownUa;
    const parsed = useMemo(
        () => (ua.trim() ? parseUserAgent(ua.trim(), isCustomMode ? 0 : touchPoints) : null),
        [ua, isCustomMode, touchPoints],
    );

    const detectFromBrowser = useCallback(() => setCustomUa(null), []);

    return {
        parsed,
        ua,
        isCustomMode,
        detectFromBrowser,
        parseCustom: setCustomUa,
    };
}
