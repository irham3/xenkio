'use client';

import { useRef, type ReactNode } from 'react';
import { CornersIn, CornersOut } from '@phosphor-icons/react/dist/ssr';
import { useFullscreen } from '@/hooks/use-fullscreen';
import { cn } from '@/lib/utils';

/** Round icon button for the top right corner of a tool. Shared so every tool puts it in the same place. */
export function FullscreenButton({
    active,
    onClick,
    className,
}: {
    active: boolean;
    onClick: () => void;
    className?: string;
}) {
    const Icon = active ? CornersIn : CornersOut;
    const label = active ? 'Exit full screen' : 'Full screen';
    return (
        <button
            type="button"
            onClick={onClick}
            title={label}
            aria-label={label}
            aria-pressed={active}
            className={cn(
                'inline-flex size-8 cursor-pointer print:hidden items-center justify-center rounded-full border border-gray-200 bg-surface text-gray-700 shadow-soft transition-colors hover:bg-washi-deep hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500',
                className,
            )}
        >
            <Icon className="size-4" weight="bold" aria-hidden />
        </button>
    );
}

/** Wraps a tool and puts a full screen button in its top right corner. */
export function FullscreenSurface({ children, className }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const { isFullscreen, isPseudo, toggle } = useFullscreen(ref);
    return (
        <div
            ref={ref}
            data-fullscreen={isFullscreen || undefined}
            className={cn(
                'relative',
                className,
                isFullscreen && 'overflow-auto bg-washi',
                isPseudo && 'fixed inset-0 z-[100]',
            )}
        >
            <FullscreenButton
                active={isFullscreen}
                onClick={toggle}
                className="absolute right-4 top-1 z-10 sm:right-8"
            />
            {children}
        </div>
    );
}
