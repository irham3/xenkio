'use client';

import { useEffect, useRef, useState } from 'react';

const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;

/** Accepts files dropped anywhere in the window. Returns whether files are being dragged over it. */
export function useWindowDrop(onFiles: (files: File[], data: DataTransfer | null) => void, enabled: boolean) {
    const [dragging, setDragging] = useState(false);
    const depth = useRef(0);
    const handler = useRef(onFiles);
    useEffect(() => {
        handler.current = onFiles;
    });

    useEffect(() => {
        if (!enabled) return;
        const enter = (event: DragEvent) => {
            if (!carriesFiles(event)) return;
            depth.current++;
            setDragging(true);
        };
        const over = (event: DragEvent) => {
            if (!carriesFiles(event)) return;
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
        };
        const leave = (event: DragEvent) => {
            if (!carriesFiles(event)) return;
            depth.current = Math.max(0, depth.current - 1);
            if (depth.current === 0) setDragging(false);
        };
        const drop = (event: DragEvent) => {
            if (!carriesFiles(event)) return;
            event.preventDefault();
            depth.current = 0;
            setDragging(false);
            handler.current([...(event.dataTransfer?.files ?? [])], event.dataTransfer);
        };
        window.addEventListener('dragenter', enter);
        window.addEventListener('dragover', over);
        window.addEventListener('dragleave', leave);
        window.addEventListener('drop', drop);
        return () => {
            window.removeEventListener('dragenter', enter);
            window.removeEventListener('dragover', over);
            window.removeEventListener('dragleave', leave);
            window.removeEventListener('drop', drop);
            depth.current = 0;
            setDragging(false);
        };
    }, [enabled]);

    return dragging;
}
