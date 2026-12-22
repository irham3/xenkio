import { useEffect, useRef } from 'react';
import { CaretDown, CaretUp, X } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import type { useEditPdf } from '../hooks/use-edit-pdf';

type Find = ReturnType<typeof useEditPdf>['find'];

/** The search field under the toolbar. Enter goes to the next hit, Shift+Enter to the one before. */
export function FindBar({ find, onRedact }: { find: Find; onRedact: () => void }) {
    const input = useRef<HTMLInputElement>(null);
    useEffect(() => {
        input.current?.focus();
        input.current?.select();
    }, []);
    const { query, matches, active, searching } = find;
    const status = searching
        ? 'Searching…'
        : query.trim() === ''
          ? ''
          : matches.length === 0
            ? 'No matches'
            : `${active + 1} of ${matches.length}`;
    return (
        <div role="search" className="flex items-center gap-2 border-b border-gray-200 bg-surface px-3 py-1.5">
            <input
                ref={input}
                type="search"
                aria-label="Find in this PDF"
                placeholder="Find in this PDF"
                value={query}
                className="h-9 w-64 max-w-full rounded-full border border-gray-300 bg-surface px-4 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                onChange={(e) => find.change(e.target.value)}
                onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Escape') find.hide();
                    else if (e.key === 'Enter') {
                        if (e.shiftKey) find.step(-1);
                        else if (matches.length > 0 && !searching) find.step(1);
                        else void find.search(query);
                    }
                }}
            />
            <span aria-live="polite" className="min-w-20 text-sm text-gray-700 tabular-nums">
                {status}
            </span>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label="Previous match"
                onClick={() => find.step(-1)}
            >
                <CaretUp className="size-4" weight="bold" />
            </Button>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label="Next match"
                onClick={() => find.step(1)}
            >
                <CaretDown className="size-4" weight="bold" />
            </Button>
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-auto"
                disabled={matches.length === 0}
                onClick={onRedact}
            >
                Redact all
            </Button>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label="Close search"
                onClick={find.hide}
            >
                <X className="size-4" weight="bold" />
            </Button>
        </div>
    );
}
