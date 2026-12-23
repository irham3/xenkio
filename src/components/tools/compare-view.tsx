'use client';

import Image from 'next/image';
import {
    useCallback,
    useLayoutEffect,
    useRef,
    useState,
    type CSSProperties,
    type KeyboardEvent,
    type PointerEvent,
    type ReactNode,
} from 'react';
import { ArrowsLeftRight } from '@phosphor-icons/react/dist/ssr';
import { useImageSize } from '@/hooks';
import { cn } from '@/lib/utils';

interface CompareViewProps {
    /** An image URL, or a node that fills the frame (such as a canvas the caller draws into). */
    before: string | ReactNode;
    after: string | ReactNode;
    /**
     * Output size in pixels; the original is stretched to it by the browser, as a plain resize would.
     * Leave both out to use the size of the `before` image URL.
     */
    width?: number;
    height?: number;
    /** 'fit' shows the whole picture; 'actual' shows one output pixel per screen pixel, scrollable. */
    zoom: 'fit' | 'actual';
    beforeAlt: string;
    afterAlt: string;
    beforeLabel?: string;
    afterLabel?: string;
    /** Tallest the frame grows to at 'fit', as a CSS length. */
    maxHeight?: string;
    /** Paint a transparency grid, so a cut-out after image does not show the before image through it. */
    checkerboard?: boolean;
}

/** The pattern that marks transparent or empty pixels. */
export const CHECKERBOARD: CSSProperties = {
    backgroundColor: 'var(--color-surface)',
    backgroundImage:
        'linear-gradient(45deg, var(--color-gray-200) 25%, transparent 25%), linear-gradient(-45deg, var(--color-gray-200) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--color-gray-200) 75%), linear-gradient(-45deg, transparent 75%, var(--color-gray-200) 75%)',
    backgroundSize: '20px 20px',
    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
};

const STEP = 5;

/** Before and after, split by a divider that follows the pointer and the arrow keys. */
function Layer({ src, alt, style }: { src: string | ReactNode; alt: string; style?: CSSProperties }) {
    if (typeof src === 'string') {
        return (
            <Image src={src} alt={alt} fill unoptimized draggable={false} className="object-contain" style={style} />
        );
    }
    return (
        <div role="img" aria-label={alt} className="absolute inset-0" style={style}>
            {src}
        </div>
    );
}

export function CompareView({
    before,
    after,
    width,
    height,
    zoom,
    beforeAlt,
    afterAlt,
    beforeLabel = 'Before',
    afterLabel = 'After',
    maxHeight = 'var(--picture-max, 70vh)',
    checkerboard = false,
}: CompareViewProps) {
    const given = width && height ? { width, height } : null;
    const measured = useImageSize(!given && typeof before === 'string' ? before : null);
    const size = given ?? measured;
    const [split, setSplit] = useState(50);
    const [scroll, setScroll] = useState({ left: 0, width: 0 });
    const frame = useRef<HTMLDivElement>(null);
    const viewport = useRef<HTMLDivElement>(null);
    const dragging = useRef(false);

    // At 100% the divider stays in the visible part, so the clip follows the scroll position.
    useLayoutEffect(() => {
        const node = viewport.current;
        if (!node || zoom !== 'actual') return;
        node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
        node.scrollTop = (node.scrollHeight - node.clientHeight) / 2;
        const update = () => setScroll({ left: node.scrollLeft, width: node.clientWidth });
        update();
        node.addEventListener('scroll', update, { passive: true });
        const observer = new ResizeObserver(update);
        observer.observe(node);
        return () => {
            node.removeEventListener('scroll', update);
            observer.disconnect();
        };
    }, [zoom, after]);

    const moveTo = useCallback((clientX: number) => {
        const rect = frame.current?.getBoundingClientRect();
        if (!rect || rect.width === 0) return;
        setSplit(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
    }, []);

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        // At 100% a drag on the picture scrolls it; only the divider itself moves the split.
        const onDivider = event.target instanceof Element && event.target.closest('[role="slider"]');
        if (zoom === 'actual' && !onDivider) return;
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        moveTo(event.clientX);
    };
    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (dragging.current) moveTo(event.clientX);
    };
    const onPointerUp = () => {
        dragging.current = false;
    };
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const next: Record<string, number> = {
            ArrowLeft: split - STEP,
            ArrowDown: split - STEP,
            ArrowRight: split + STEP,
            ArrowUp: split + STEP,
            PageDown: split - 25,
            PageUp: split + 25,
            Home: 0,
            End: 100,
        };
        if (!(event.key in next)) return;
        event.preventDefault();
        setSplit(Math.min(100, Math.max(0, next[event.key])));
    };

    const clipFromLeft = zoom === 'actual' ? scroll.left + (split / 100) * scroll.width : null;
    const afterClip = clipFromLeft === null ? `inset(0 0 0 ${split}%)` : `inset(0 0 0 ${Math.max(0, clipFromLeft)}px)`;

    const pictures = (
        <>
            <Layer src={before} alt={beforeAlt} />
            <Layer
                src={after}
                alt={afterAlt}
                style={checkerboard ? { ...CHECKERBOARD, clipPath: afterClip } : { clipPath: afterClip }}
            />
        </>
    );

    // Measuring the before image takes a frame; nothing to compare until then.
    if (!size) return null;

    return (
        <div data-picture="">
            <div
                ref={frame}
                className={cn(
                    'relative mx-auto select-none overflow-hidden rounded-lg bg-washi-deep',
                    zoom === 'fit' && 'max-w-full touch-pan-y',
                    zoom === 'actual' && 'h-[min(70vh,560px)] w-full',
                )}
                style={
                    zoom === 'fit'
                        ? {
                              ...(checkerboard && CHECKERBOARD),
                              aspectRatio: `${size.width} / ${size.height}`,
                              maxHeight,
                              width: `min(100%, calc(${maxHeight} * ${size.width / size.height}))`,
                          }
                        : checkerboard
                          ? CHECKERBOARD
                          : undefined
                }
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
            >
                {zoom === 'fit' ? (
                    pictures
                ) : (
                    <div ref={viewport} className="absolute inset-0 overflow-auto overscroll-contain">
                        <div className="relative" style={{ width: size.width, height: size.height }}>
                            {pictures}
                        </div>
                    </div>
                )}
                <span className="pointer-events-none absolute top-3 left-3 bg-surface px-3 py-1 font-semibold text-ink shadow-sm -rotate-2">
                    {beforeLabel}
                </span>
                <span className="pointer-events-none absolute theme-fixed top-3 right-3 rotate-2 bg-marker px-3 py-1 font-semibold text-ink shadow-sm">
                    {afterLabel}
                </span>
                <div
                    role="slider"
                    tabIndex={0}
                    aria-label={`Divider between ${beforeLabel.toLowerCase()} and ${afterLabel.toLowerCase()}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(split)}
                    aria-valuetext={`${Math.round(split)}% ${beforeLabel.toLowerCase()}`}
                    onKeyDown={onKeyDown}
                    className="group absolute inset-y-0 z-10 -ml-[22px] flex w-11 cursor-ew-resize touch-none justify-center focus-visible:outline-none"
                    style={{ left: `${split}%` }}
                >
                    <span className="h-full w-0.5 bg-surface shadow-[0_0_0_1px_rgba(0,0,0,0.25)]" aria-hidden />
                    <span
                        aria-hidden
                        className="absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border-2 border-surface bg-solid text-white group-focus-visible:ring-2 group-focus-visible:ring-primary group-focus-visible:ring-offset-2"
                    >
                        <ArrowsLeftRight weight="bold" className="size-4" />
                    </span>
                </div>
            </div>
        </div>
    );
}
