'use client';

import { useEffect, useRef, useState } from 'react';

const hasFiles = (event: DragEvent) => Boolean(event.dataTransfer?.types.includes('Files'));

/** Accepts files dropped anywhere on the page; `dragging` is true while files are held over it. */
export function useWindowDrop(onFiles: (files: File[]) => void) {
    const [dragging, setDragging] = useState(false);
    const onFilesRef = useRef(onFiles);
    useEffect(() => {
        onFilesRef.current = onFiles;
    }, [onFiles]);

    useEffect(() => {
        // dragenter and dragleave fire for every child element, so count them.
        let depth = 0;
        const enter = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            depth += 1;
            setDragging(true);
        };
        const over = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
        };
        const leave = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            depth = Math.max(0, depth - 1);
            if (depth === 0) setDragging(false);
        };
        const drop = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            depth = 0;
            setDragging(false);
            const files = Array.from(event.dataTransfer?.files ?? []);
            if (files.length > 0) onFilesRef.current(files);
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
        };
    }, []);

    return dragging;
}
