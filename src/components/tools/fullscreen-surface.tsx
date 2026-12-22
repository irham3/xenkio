'use client';

import { CornersIn, CornersOut } from '@phosphor-icons/react/dist/ssr';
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
