'use client';

import { useEffect, type RefObject } from 'react';
import type { PreviewHandle } from '../components/preview';
import type { Edit, SourceInfo } from '../types';
import type { useHistory } from './use-history';

interface ShortcutOptions {
    info: SourceInfo | null;
    current: number;
    exporting: boolean;
    setIn: (time: number) => boolean;
    setOut: (time: number) => boolean;
    history: ReturnType<typeof useHistory<Edit>>;
    previewRef: RefObject<PreviewHandle | null>;
}

export function useEditorShortcuts({ info, current, exporting, setIn, setOut, history, previewRef }: ShortcutOptions) {
    // Keyboard shortcuts, except while typing in a field
    useEffect(() => {
        if (!info) return;
        const onKey = (event: KeyboardEvent) => {
            const target = event.target instanceof Element ? event.target : null;
            if (exporting || target?.closest('input, textarea, select, video, [contenteditable="true"]')) return;
            const mod = event.metaKey || event.ctrlKey;
            const key = event.key.toLowerCase();
            if (mod && key === 'z') {
                event.preventDefault();
                if (event.shiftKey) history.redo();
                else history.undo();
                return;
            }
            if (mod && key === 'y') {
                event.preventDefault();
                history.redo();
                return;
            }
            if (mod || event.altKey) return;
            if (target?.closest('[role="slider"], [role="group"]') && key.startsWith('arrow')) return;
            if (key === ' ' || key === 'k') {
                if (target?.closest('button, a, [role="slider"]') && key === ' ') return;
                event.preventDefault();
                previewRef.current?.toggle();
            } else if (key === 'i') {
                setIn(current);
            } else if (key === 'o') {
                setOut(current);
            } else if (key === 'arrowleft' || key === 'arrowright') {
                event.preventDefault();
                const direction = key === 'arrowleft' ? -1 : 1;
                if (event.shiftKey) previewRef.current?.seek(current + direction);
                else previewRef.current?.step(direction);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [info, current, exporting, setIn, setOut, history, previewRef]);
}
