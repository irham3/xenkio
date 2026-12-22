import { useState, useCallback, useMemo, useRef, useEffect, useDeferredValue } from 'react';
import { markdownToHtml, SAMPLE_MARKDOWN } from '../lib/markdown-utils';
import { ViewMode } from '../types';

const DRAFT_KEY = 'xenkio:markdown-editor';
const HISTORY_LIMIT = 200;
const TYPING_PAUSE_MS = 1000;

// Storage can be blocked or full; the editor works without it.
function readDraft(): string | null {
    try {
        return localStorage.getItem(DRAFT_KEY);
    } catch {
        return null;
    }
}

function writeDraft(value: string): void {
    try {
        // The untouched sample is not the visitor's work, so it is not kept as a draft.
        if (value === SAMPLE_MARKDOWN) localStorage.removeItem(DRAFT_KEY);
        else localStorage.setItem(DRAFT_KEY, value);
    } catch {
        // Ignore: autosave is a convenience.
    }
}

/** Without an initial value the editor keeps a draft in this browser. */
export function useMarkdownEditor(initialValue?: string) {
    const autosave = initialValue === undefined;
    const [markdown, setMarkdown] = useState(initialValue ?? SAMPLE_MARKDOWN);
    const [viewMode, setViewMode] = useState<ViewMode>('split');
    const [isMounted, setIsMounted] = useState(false);

    // History management
    const historyRef = useRef<{
        past: string[];
        present: string;
        future: string[];
        editedAt: number;
    }>({
        past: [],
        present: initialValue ?? SAMPLE_MARKDOWN,
        future: [],
        editedAt: 0,
    });

    useEffect(() => {
        const timer = setTimeout(() => {
            const draft = autosave ? readDraft() : null;
            if (draft !== null) {
                historyRef.current.present = draft;
                setMarkdown(draft);
            }
            setIsMounted(true);
        }, 0);
        return () => clearTimeout(timer);
    }, [autosave]);

    useEffect(() => {
        if (autosave && isMounted) writeDraft(markdown);
    }, [autosave, isMounted, markdown]);

    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);

    // Convert markdown to HTML whenever markdown changes (the sanitiser needs the browser)
    const deferredMarkdown = useDeferredValue(markdown);
    const html = useMemo(() => (isMounted ? markdownToHtml(deferredMarkdown) : ''), [isMounted, deferredMarkdown]);

    const updateMarkdown = useCallback((value: string) => {
        const history = historyRef.current;
        if (value !== history.present) {
            // Consecutive keystrokes share one undo step.
            const isTyping =
                history.past.length > 0 &&
                Date.now() - history.editedAt < TYPING_PAUSE_MS &&
                Math.abs(value.length - history.present.length) <= 1;
            if (!isTyping) history.past.push(history.present);
            history.present = value;
            history.future = [];
            history.editedAt = Date.now();

            if (history.past.length > HISTORY_LIMIT) {
                history.past.shift();
            }

            setCanUndo(true);
            setCanRedo(false);
        }
        setMarkdown(value);
    }, []);

    const undo = useCallback(() => {
        const { past, present, future } = historyRef.current;
        if (past.length === 0) return;

        const previous = past.pop();
        if (previous !== undefined) {
            future.unshift(present);
            historyRef.current.present = previous;
            historyRef.current.editedAt = 0;
            setMarkdown(previous);
            setCanUndo(past.length > 0);
            setCanRedo(true);
        }
    }, []);

    const redo = useCallback(() => {
        const { past, present, future } = historyRef.current;
        if (future.length === 0) return;

        const next = future.shift();
        if (next !== undefined) {
            past.push(present);
            historyRef.current.present = next;
            historyRef.current.editedAt = 0;
            setMarkdown(next);
            setCanUndo(true);
            setCanRedo(future.length > 0);
        }
    }, []);

    const clearMarkdown = useCallback(() => {
        updateMarkdown('');
    }, [updateMarkdown]);

    const resetToSample = useCallback(() => {
        updateMarkdown(SAMPLE_MARKDOWN);
    }, [updateMarkdown]);

    return {
        markdown,
        html,
        viewMode,
        setViewMode,
        updateMarkdown,
        clearMarkdown,
        resetToSample,
        undo,
        redo,
        canUndo,
        canRedo,
        isMounted,
    };
}
