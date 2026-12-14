'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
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
        // A failed tag never fires again, so drop it to let the next visit retry.
        const fail = () => {
            script.remove();
            reject(new Error('Turnstile did not load'));
        };
        script.addEventListener('load', () => (window.turnstile ? resolve(window.turnstile) : fail()));
        script.addEventListener('error', fail);
        if (!existing) document.head.appendChild(script);
    });
}

function subscribeOnline(onChange: () => void) {
    window.addEventListener('online', onChange);
    window.addEventListener('offline', onChange);
    return () => {
        window.removeEventListener('online', onChange);
        window.removeEventListener('offline', onChange);
    };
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
    const [loadFailed, setLoadFailed] = useState(false);
    // Offline the cached script still loads, but its challenge never answers, so ask the browser too.
    const online = useSyncExternalStore(
        subscribeOnline,
        () => navigator.onLine,
        () => true,
    );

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
            .catch(() => {
                if (cancelled) return;
                onTokenRef.current(null);
                setLoadFailed(true);
            });

        return () => {
            cancelled = true;
            if (widgetIdRef.current && window.turnstile) window.turnstile.remove(widgetIdRef.current);
            widgetIdRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (resetKey > 0 && widgetIdRef.current && window.turnstile) window.turnstile.reset(widgetIdRef.current);
    }, [resetKey]);

    return (
        <>
            <div ref={containerRef} />
            {(loadFailed || !online) && (
                <p role="alert" className="text-sm text-error-600">
                    The human check could not load, so no link can be created. Check your internet connection or content
                    blocker, then reload the page.
                </p>
            )}
        </>
    );
}
