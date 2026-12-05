import { useState, useEffect, useCallback, type RefObject } from 'react';

const MAX_STEPS = 20;

/** Undo and redo for the editing canvas, with Ctrl/Cmd+Z, Shift+Z and Y shortcuts. */
export function useEditHistory(canvasRef: RefObject<HTMLCanvasElement | null>) {
    const [history, setHistory] = useState<ImageData[]>([]);
    const [historyStep, setHistoryStep] = useState(-1);

    const resetHistory = useCallback((initial: ImageData) => {
        setHistory([initial]);
        setHistoryStep(0);
    }, []);

    const pushHistory = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const newState = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const newHistory = history.slice(0, historyStep + 1);
        newHistory.push(newState);
        if (newHistory.length > MAX_STEPS) newHistory.shift();

        setHistory(newHistory);
        setHistoryStep(newHistory.length - 1);
    };

    const undo = useCallback(() => {
        if (historyStep <= 0) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const prevStep = historyStep - 1;
        ctx.putImageData(history[prevStep], 0, 0);
        setHistoryStep(prevStep);
    }, [canvasRef, history, historyStep]);

    const redo = useCallback(() => {
        if (historyStep >= history.length - 1) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const nextStep = historyStep + 1;
        ctx.putImageData(history[nextStep], 0, 0);
        setHistoryStep(nextStep);
    }, [canvasRef, history, historyStep]);

    // Shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                if (e.shiftKey) {
                    e.preventDefault();
                    redo();
                } else {
                    e.preventDefault();
                    undo();
                }
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                redo();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [undo, redo]);

    return {
        pushHistory,
        undo,
        redo,
        resetHistory,
        canUndo: historyStep > 0,
        canRedo: historyStep < history.length - 1,
    };
}
