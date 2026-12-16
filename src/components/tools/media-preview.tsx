'use client';

import { useCallback, useRef, type ReactNode, type SyntheticEvent } from 'react';
import { Eye } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

/** A "Preview" button that opens the before and after of one file. Nothing is loaded until it opens. */
export function PreviewDialog({ name, children }: { name: string; children: ReactNode }) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="pointer-coarse:h-11" aria-label={`Preview ${name}`}>
                    <Eye className="mr-1.5 size-4" weight="bold" />
                    Preview
                </Button>
            </DialogTrigger>
            <DialogContent
                className="max-h-[92vh] max-w-5xl grid-cols-1 overflow-y-auto sm:rounded-2xl"
                data-lenis-prevent
            >
                <DialogHeader>
                    <DialogTitle className="truncate pr-8">{name}</DialogTitle>
                    <DialogDescription>Before and after. Your file stays on your device.</DialogDescription>
                </DialogHeader>
                {children}
            </DialogContent>
        </Dialog>
    );
}

/** Gives a media element an object URL for as long as it is on screen. */
export function useBlobSrc(blob: Blob) {
    return useCallback(
        (node: HTMLVideoElement | HTMLImageElement | null) => {
            if (!node) return;
            const url = URL.createObjectURL(blob);
            node.src = url;
            return () => URL.revokeObjectURL(url);
        },
        [blob],
    );
}

function Side({ label, children }: { label: string; children: ReactNode }) {
    return (
        <figure className="min-w-0 space-y-1.5">
            <figcaption className="text-sm font-medium text-ink">{label}</figcaption>
            {children}
        </figure>
    );
}

const MEDIA_CLASS = 'max-h-[60vh] w-full rounded-lg bg-washi-deep object-contain';

type VideoProps = Omit<React.ComponentProps<'video'>, 'ref'> & {
    blob: Blob;
    label: string;
    playerRef?: React.RefObject<HTMLVideoElement | null>;
};

function Video({ blob, label, playerRef, ...props }: VideoProps) {
    const src = useBlobSrc(blob);
    const attach = useCallback(
        (node: HTMLVideoElement | null) => {
            if (playerRef) playerRef.current = node;
            return src(node);
        },
        [src, playerRef],
    );
    const note = useRef<HTMLParagraphElement>(null);
    return (
        <>
            <video
                {...props}
                ref={attach}
                controls
                playsInline
                preload="metadata"
                aria-label={label}
                className={MEDIA_CLASS}
                onError={() => note.current?.removeAttribute('hidden')}
            />
            <p ref={note} hidden className="text-xs text-gray-600">
                Your browser cannot play this format. The file itself is fine.
            </p>
        </>
    );
}

/** Two videos side by side; playing, pausing or seeking one does the same to the other. */
export function VideoCompare({ before, after }: { before: Blob | null; after: Blob }) {
    const first = useRef<HTMLVideoElement>(null);
    const second = useRef<HTMLVideoElement>(null);

    const follow = (event: SyntheticEvent<HTMLVideoElement>) => {
        const source = event.currentTarget;
        const other = source === first.current ? second.current : first.current;
        if (!other) return;
        // The small gap keeps the two from answering each other forever
        if (Math.abs(other.currentTime - source.currentTime) > 0.25) other.currentTime = source.currentTime;
        if (source.paused && !other.paused) other.pause();
        if (!source.paused && other.paused) void other.play().catch(() => undefined);
    };
    const sync = { onPlay: follow, onPause: follow, onSeeked: follow };

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Side label="Before">
                {before ? (
                    <Video playerRef={first} blob={before} label="Original video" {...sync} />
                ) : (
                    <p className="text-sm text-gray-600">The original is read from Drive, so it is not shown here.</p>
                )}
            </Side>
            <Side label="After">
                {/* Muted when both play, so the sound is not doubled */}
                <Video playerRef={second} blob={after} label="Compressed video" muted={before !== null} {...sync} />
            </Side>
        </div>
    );
}

/** A video next to the GIF made from it. */
export function GifCompare({ before, after }: { before: Blob; after: Blob }) {
    const gif = useBlobSrc(after);
    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Side label="Before (video)">
                <Video blob={before} label="Original video" muted loop autoPlay />
            </Side>
            <Side label="After (GIF)">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img ref={gif} alt="Finished GIF" className={MEDIA_CLASS} />
            </Side>
        </div>
    );
}
