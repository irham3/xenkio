'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useSonner } from 'sonner';
import { setContext, track } from '@/lib/analytics';
import { contextOf } from '@/lib/analytics-page-context';
import { watchPage } from '@/lib/analytics-listeners';
import { secondsSince } from '@/lib/analytics-props';

/** Counts error toasts by tool. Their text is left out because it can quote a file name. */
function useErrorToastTracking() {
    const { toasts } = useSonner();
    const seen = useRef<ReadonlySet<string | number>>(new Set());

    useEffect(() => {
        const errors = toasts.filter((toast) => toast.type === 'error').map((toast) => toast.id);
        errors.filter((id) => !seen.current.has(id)).forEach(() => track('error_shown'));
        seen.current = new Set(errors);
    }, [toasts]);
}

/** Page views for every route, plus one `tool_used` per tool visit once the visitor acts on the tool. */
export function Analytics() {
    const pathname = usePathname();
    useErrorToastTracking();
    useEffect(watchPage, []);

    useEffect(() => {
        const context = contextOf(pathname);
        setContext(context);
        track('$pageview');
        if (!context.tool) return;

        const opened = performance.now();
        const acted = (event: Event) =>
            event.target instanceof Element &&
            Boolean(event.target.closest(event.type === 'click' ? '.tool-body button' : '.tool-body'));
        const types = ['click', 'change', 'drop'];
        const onAction = (event: Event) => {
            if (!acted(event)) return;
            track('tool_used', { first_action: event.type, seconds_to_first_action: secondsSince(opened) });
            types.forEach((type) => document.removeEventListener(type, onAction, true));
        };
        types.forEach((type) => document.addEventListener(type, onAction, true));
        return () => types.forEach((type) => document.removeEventListener(type, onAction, true));
    }, [pathname]);

    return null;
}
