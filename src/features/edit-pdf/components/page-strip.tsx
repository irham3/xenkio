import { useEffect, useRef } from 'react';
import { ArrowClockwise, ArrowDown, ArrowUp, Copy, Trash } from '@phosphor-icons/react/dist/ssr';
import { PageCanvas, type LoadedPdf, type PageInfo } from '@/features/sign-pdf/placement';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { PageRef } from '../types';

interface PageStripProps {
    sources: LoadedPdf[];
    refs: PageRef[];
    pages: Record<number, PageInfo>;
    rotations: Record<number, number>;
    currentKey: number;
    onGo: (key: number) => void;
    onRotate: (key: number) => void;
    onDuplicate: (key: number) => void;
    onMove: (position: number, delta: -1 | 1) => void;
    onRemove: (key: number) => void;
}

/** Page thumbnails, drawn only when scrolled into view, so a file of hundreds of pages stays light. */
export function PageStrip({
    sources,
    refs,
    pages,
    rotations,
    currentKey,
    onGo,
    onRotate,
    onDuplicate,
    onMove,
    onRemove,
}: PageStripProps) {
    const current = useRef<HTMLLIElement>(null);
    useEffect(() => {
        current.current?.scrollIntoView({ block: 'nearest' });
    }, [currentKey]);

    return (
        <ol
            data-lenis-prevent
            className="scrollbar-hide flex h-full flex-col gap-3 overflow-y-auto p-3"
            aria-label="Pages"
        >
            {refs.map((ref, position) => {
                const active = ref.key === currentKey;
                const info = pages[ref.key];
                const act = (label: string, run: () => void, icon: typeof Trash, disabled = false, danger = false) => {
                    const Icon = icon;
                    return (
                        <Button
                            variant="ghost"
                            size="icon"
                            className={cn('size-8', danger && 'hover:bg-error-50 hover:text-error-600')}
                            aria-label={`${label} (page ${position + 1})`}
                            title={label}
                            disabled={disabled}
                            onClick={run}
                        >
                            <Icon className="size-4" weight="duotone" />
                        </Button>
                    );
                };
                return (
                    <li key={ref.key} ref={active ? current : undefined} className="flex flex-col items-center gap-1">
                        <button
                            type="button"
                            aria-current={active ? 'page' : undefined}
                            aria-label={`Go to page ${position + 1}`}
                            onClick={() => onGo(ref.key)}
                            className={cn(
                                'block w-full overflow-hidden rounded-lg border-2 bg-surface',
                                active ? 'border-primary' : 'border-gray-200 hover:border-gray-400',
                            )}
                        >
                            <span
                                className="relative block w-full"
                                style={{ aspectRatio: `${info.width} / ${info.height}` }}
                            >
                                {!ref.blank && (
                                    <PageCanvas
                                        doc={sources[ref.source].doc}
                                        pageIndex={ref.index}
                                        rotation={rotations[ref.key] ?? 0}
                                        className="absolute inset-0"
                                    />
                                )}
                            </span>
                        </button>
                        <span
                            className={cn('font-mono text-xs', active ? 'font-semibold text-brand' : 'text-gray-600')}
                        >
                            {position + 1}
                        </span>
                        {active && (
                            <div className="flex flex-wrap justify-center">
                                {act('Rotate', () => onRotate(ref.key), ArrowClockwise)}
                                {act('Duplicate page', () => onDuplicate(ref.key), Copy)}
                                {act('Move up', () => onMove(position, -1), ArrowUp, position === 0)}
                                {act('Move down', () => onMove(position, 1), ArrowDown, position === refs.length - 1)}
                                {act('Delete page', () => onRemove(ref.key), Trash, refs.length === 1, true)}
                            </div>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
