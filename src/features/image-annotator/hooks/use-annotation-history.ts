import { useState, useCallback } from 'react';
import type { Annotation } from '../types';

export function useAnnotationHistory() {
    const [annotations, setAnnotations] = useState<Annotation[]>([]);
    const [history, setHistory] = useState<Annotation[][]>([[]]);
    const [historyIdx, setHistoryIdx] = useState(0);

    const pushHistory = useCallback(
        (newAnns: Annotation[]) => {
            const truncated = history.slice(0, historyIdx + 1);
            const next = [...truncated, newAnns];
            setHistory(next);
            setHistoryIdx(next.length - 1);
            setAnnotations(newAnns);
        },
        [history, historyIdx],
    );

    const undo = useCallback(() => {
        if (historyIdx === 0) return;
        const idx = historyIdx - 1;
        setHistoryIdx(idx);
        setAnnotations(history[idx]);
    }, [history, historyIdx]);

    const redo = useCallback(() => {
        if (historyIdx >= history.length - 1) return;
        const idx = historyIdx + 1;
        setHistoryIdx(idx);
        setAnnotations(history[idx]);
    }, [history, historyIdx]);

    const resetHistory = useCallback(() => {
        setAnnotations([]);
        setHistory([[]]);
        setHistoryIdx(0);
    }, []);

    return {
        annotations,
        setAnnotations,
        pushHistory,
        undo,
        redo,
        resetHistory,
        canUndo: historyIdx !== 0,
        canRedo: historyIdx < history.length - 1,
    };
}
