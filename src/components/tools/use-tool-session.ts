'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { useFullscreen } from '@/hooks/use-fullscreen';
import { track } from '@/lib/analytics';
import { hasDrafts, restoreDrafts, takeDrafts } from '@/lib/tool-drafts';

const UNDO_MS = 8000;
const noSubscription = () => () => undefined;

/** Controls that only change the view, such as opening a form, are marked with `data-idle`. */
const startsWork = (target: EventTarget | null) =>
    target instanceof Element && target.closest('button') !== null && target.closest('[data-idle]') === null;

/**
 * What the page frame knows about the tool inside it: whether anything was done, full screen, and starting over.
 * Starting over mounts a fresh copy of the tool. The old one stays hidden until Undo is no longer offered, so undo
 * brings back files, results and settings exactly as they were.
 */
export function useToolSession(path: string) {
    const surface = useRef<HTMLDivElement>(null);
    const fullscreen = useFullscreen(surface);
    const [runs, setRuns] = useState<{ current: number; previous: number | null }>({ current: 0, previous: null });
    const [touched, setTouched] = useState(false);
    const drafted = useSyncExternalStore(
        noSubscription,
        () => hasDrafts(path),
        () => false,
    );

    useEffect(() => {
        const element = surface.current;
        if (!element) return;
        const touch = () => setTouched(true);
        const onClick = (event: MouseEvent) => {
            if (startsWork(event.target)) touch();
        };
        const events = ['input', 'change', 'drop'] as const;
        events.forEach((name) => element.addEventListener(name, touch));
        element.addEventListener('click', onClick);
        document.addEventListener('paste', touch);
        return () => {
            events.forEach((name) => element.removeEventListener(name, touch));
            element.removeEventListener('click', onClick);
            document.removeEventListener('paste', touch);
        };
    }, []);

    const startOver = useCallback(() => {
        track('tool_started_over');
        const old = runs.current;
        const drafts = takeDrafts(path);
        const forget = () => setRuns((now) => (now.previous === old ? { ...now, previous: null } : now));
        const undo = () => {
            restoreDrafts(drafts);
            setRuns({ current: old, previous: null });
            setTouched(true);
        };
        setRuns({ current: Math.max(old, runs.previous ?? 0) + 1, previous: old });
        setTouched(false);
        surface.current?.focus({ preventScroll: true });
        toast('Started over', {
            id: 'start-over',
            duration: UNDO_MS,
            action: { label: 'Undo', onClick: undo },
            onAutoClose: forget,
            onDismiss: forget,
        });
    }, [path, runs]);

    return { surface, fullscreen, runs, hasWork: touched || drafted, startOver };
}

export type ToolSession = ReturnType<typeof useToolSession>;
