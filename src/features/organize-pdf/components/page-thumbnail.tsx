'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import { BoardPage } from '../lib/board';

interface PageThumbnailProps {
    page: BoardPage;
    /** Page size as it appears, used for blank pages and the placeholder shape. */
    size?: { width: number; height: number };
    thumbnail: (fileId: string, pageIndex: number) => Promise<string>;
    /** Starts rendering without waiting to be scrolled into view, for the drag preview. */
    eager?: boolean;
}

/** One page drawn small, rendered only once it nears the viewport, turned by its extra rotation. */
export function PageThumbnail({ page, size, thumbnail, eager = false }: PageThumbnailProps) {
    const boxRef = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(eager);
    const [url, setUrl] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const fileId = page.kind === 'page' ? page.fileId : null;
    const pageIndex = page.kind === 'page' ? page.pageIndex : -1;

    useEffect(() => {
        const box = boxRef.current;
        if (visible || !box) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setVisible(true);
                observer.disconnect();
            },
            { rootMargin: '300px' },
        );
        observer.observe(box);
        return () => observer.disconnect();
    }, [visible]);

    useEffect(() => {
        if (!visible || fileId === null) return;
        let current = true;
        thumbnail(fileId, pageIndex).then(
            (next) => {
                if (current) setUrl(next);
            },
            (error: unknown) => {
                if (!current) return;
                if (!(error instanceof DOMException && error.name === 'AbortError')) {
                    console.warn(`Page ${pageIndex + 1} preview failed:`, error);
                }
                setFailed(true);
            },
        );
        return () => {
            current = false;
        };
    }, [visible, fileId, pageIndex, thumbnail]);

    const ratio = size && size.width > 0 && size.height > 0 ? size.width / size.height : 612 / 792;

    return (
        <div ref={boxRef} className="relative grid aspect-square w-full place-items-center overflow-hidden">
            <div
                className="grid max-h-full max-w-full place-items-center transition-transform duration-200 ease-out motion-reduce:transition-none"
                style={{
                    rotate: `${page.rotation}deg`,
                    aspectRatio: ratio,
                    height: ratio < 1 ? '100%' : 'auto',
                    width: ratio < 1 ? 'auto' : '100%',
                }}
            >
                {page.kind === 'blank' ? (
                    <div className="theme-fixed size-full rounded-sm border border-gray-200 bg-white" />
                ) : url ? (
                    <div className="theme-fixed relative size-full overflow-hidden rounded-sm border border-gray-200 bg-white">
                        <Image src={url} alt="" fill unoptimized draggable={false} className="object-contain" />
                    </div>
                ) : (
                    <div className="theme-fixed grid size-full place-items-center rounded-sm border border-gray-200 bg-white">
                        {failed ? (
                            <FileText className="size-8 text-gray-300" weight="bold" aria-hidden="true" />
                        ) : (
                            <SpinnerGap
                                className="size-5 text-gray-300 motion-safe:animate-spin"
                                weight="bold"
                                aria-hidden="true"
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
