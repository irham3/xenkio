'use client';

import { BookmarkSimple } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

interface FavoriteButtonProps {
    saved: boolean;
    onToggle: () => void;
}

/** Saves the tool to the visitor's favorites in this browser. */
export function FavoriteButton({ saved, onToggle }: FavoriteButtonProps) {
    return (
        <button
            type="button"
            aria-pressed={saved}
            onClick={onToggle}
            className={cn(
                'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
                saved
                    ? 'border-solid bg-solid text-white'
                    : 'border-primary-950/25 bg-surface text-ink hover:border-primary-950/50',
            )}
        >
            <BookmarkSimple className="size-4" weight={saved ? 'fill' : 'regular'} aria-hidden="true" />
            {saved ? 'Saved' : 'Save'}
        </button>
    );
}
