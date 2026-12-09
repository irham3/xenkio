'use client';

import { useEffect, useRef } from 'react';
import { TURNSTILE_SITE_KEY, TURNSTILE_TEST_SITE_KEY } from '../lib/config';

interface TurnstileApi {
    render(
        container: HTMLElement,
        options: {
            sitekey: string;
            theme: 'light' | 'dark';
            callback: (token: string) => void;
            'expired-callback': () => void;
            'error-callback': () => void;
        },
    ): string;
    reset(widgetId: string): void;
    remove(widgetId: string): void;
}

declare global {
    interface Window {
        turnstile?: TurnstileApi;
    }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function loadScript(): Promise<TurnstileApi> {
    return new Promise((resolve, reject) => {
        if (window.turnstile) return resolve(window.turnstile);
        const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
        const script = existing ?? Object.assign(document.createElement('script'), { src: SCRIPT_SRC, async: true });
        script.addEventListener('load', () => (window.turnstile ? resolve(window.turnstile) : reject()));
        script.addEventListener('error', () => reject(new Error('Turnstile did not load')));
        if (!existing) document.head.appendChild(script);
    });
}

interface TurnstileWidgetProps {
    /** Called with a fresh single-use token, or null when it expires or fails. */
    onToken: (token: string | null) => void;
    /** Change this value to ask for a new challenge, for example after each created link. */
    resetKey: number;
}

export function TurnstileWidget({ onToken, resetKey }: TurnstileWidgetProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);
    const onTokenRef = useRef(onToken);

    useEffect(() => {
        onTokenRef.current = onToken;
    }, [onToken]);

    useEffect(() => {
        let cancelled = false;
        const container = containerRef.current;
        if (!container) return;
        const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

        loadScript()
            .then((turnstile) => {
                if (cancelled) return;
                widgetIdRef.current = turnstile.render(container, {
                    sitekey: isLocal ? TURNSTILE_TEST_SITE_KEY : TURNSTILE_SITE_KEY,
                    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
                    callback: (token) => onTokenRef.current(token),
                    'expired-callback': () => onTokenRef.current(null),
                    'error-callback': () => onTokenRef.current(null),
                });
            })
            .catch(() => onTokenRef.current(null));

        return () => {
            cancelled = true;
            if (widgetIdRef.current && window.turnstile) window.turnstile.remove(widgetIdRef.current);
            widgetIdRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (resetKey > 0 && widgetIdRef.current && window.turnstile) window.turnstile.reset(widgetIdRef.current);
    }, [resetKey]);

    return <div ref={containerRef} />;
}
