'use client';

import { useEffect, useRef, useState } from 'react';
import { FilePreview } from '@/components/tools/file-preview';
import { kindOf } from '@/lib/file-kinds';
import { displayName, extractEntry } from '../lib/zip-utils';
import type { ZipFileEntry } from '../types';

// Larger files stay packed until the person downloads them.
const MAX_PREVIEW_BYTES = 30 * 1024 ** 2;
const UNREAD = new Blob();

function canPreview({ path, size }: ZipFileEntry): boolean {
    const kind = kindOf(path, '');
    return (kind === 'image' || kind === 'pdf') && size !== undefined && size <= MAX_PREVIEW_BYTES;
}

/** Unpacks an image or PDF only while its row is in view, so a big archive never sits in memory. */
export function ZipEntryPreview({ entry }: { entry: ZipFileEntry }) {
    const frameRef = useRef<HTMLDivElement>(null);
    const [blob, setBlob] = useState<Blob | null>(null);
    const isPreviewable = canPreview(entry);

    useEffect(() => {
        const frame = frameRef.current;
        if (!frame || !isPreviewable) return;
        let isVisible = false;
        const observer = new IntersectionObserver(([{ isIntersecting }]) => {
            isVisible = isIntersecting;
            if (!isIntersecting) {
                setBlob(null);
                return;
            }
            extractEntry(entry).then(
                (unpacked) => {
                    if (isVisible) setBlob(unpacked);
                },
                () => undefined, // a damaged entry keeps its plain icon; downloading it reports why
            );
        });
        observer.observe(frame);
        return () => {
            isVisible = false;
            observer.disconnect();
        };
    }, [entry, isPreviewable]);

    return (
        <div ref={frameRef} className="shrink-0">
            <FilePreview file={blob ?? UNREAD} name={blob ? displayName(entry.path) : ''} />
        </div>
    );
}
