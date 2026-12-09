import { useEffect, useRef, useState } from 'react';

const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;

/**
 * Accepts files dropped anywhere on the page and reports whether a drag is over it. A drop that
 * a nearer drop zone already handled (and so marked as handled) is left alone.
 */
export function usePageDrop(onFiles: (files: File[]) => void): boolean {
    const [active, setActive] = useState(false);
    const onFilesRef = useRef(onFiles);

    useEffect(() => {
        onFilesRef.current = onFiles;
    }, [onFiles]);

    useEffect(() => {
        // dragenter and dragleave fire for every child crossed, so count them.
        let depth = 0;
        const onEnter = (event: DragEvent) => {
            if (!carriesFiles(event)) return;
            depth += 1;
            setActive(true);
        };
        const onLeave = (event: DragEvent) => {
            if (!carriesFiles(event)) return;
            depth = Math.max(0, depth - 1);
            if (depth === 0) setActive(false);
        };
        const onOver = (event: DragEvent) => {
            // Without this the browser would open the PDF in place of the page.
            if (carriesFiles(event)) event.preventDefault();
        };
        const onDrop = (event: DragEvent) => {
            depth = 0;
            setActive(false);
            if (!carriesFiles(event) || event.defaultPrevented) return;
            event.preventDefault();
            const files = [...(event.dataTransfer?.files ?? [])];
            if (files.length > 0) onFilesRef.current(files);
        };
        window.addEventListener('dragenter', onEnter);
        window.addEventListener('dragleave', onLeave);
        window.addEventListener('dragover', onOver);
        window.addEventListener('drop', onDrop);
        return () => {
            window.removeEventListener('dragenter', onEnter);
            window.removeEventListener('dragleave', onLeave);
            window.removeEventListener('dragover', onOver);
            window.removeEventListener('drop', onDrop);
        };
    }, []);

    return active;
}
