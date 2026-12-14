'use client';

/* eslint-disable @next/next/no-img-element -- thumbnails are data URLs made in this page */
import { X } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Screenshot } from '../hooks/use-screenshots';

function note({ scan, history }: Screenshot) {
    if (scan.status === 'queued') return 'Waiting';
    if (scan.status === 'running') return 'Reading…';
    if (scan.status !== 'done') return 'Not checked';
    const visible = history.boxes.filter((box) => !box.on).length;
    return visible > 0 ? `${visible} to check` : 'Checked';
}

export function ShotList({
    items,
    selectedId,
    onSelect,
    onRemove,
}: {
    items: Screenshot[];
    selectedId: string;
    onSelect: (id: string) => void;
    onRemove: (id: string) => void;
}) {
    return (
        <ul className="flex flex-wrap gap-3" aria-label="Screenshots">
            {items.map((item) => (
                <li
                    key={item.id}
                    className={cn(
                        'flex items-center gap-1 rounded-lg border border-gray-200 bg-surface pr-1',
                        item.id === selectedId && 'border-primary bg-primary-50',
                    )}
                >
                    <button
                        type="button"
                        aria-current={item.id === selectedId}
                        onClick={() => onSelect(item.id)}
                        className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg p-2 text-left focus-visible:outline-2 focus-visible:outline-primary"
                    >
                        <img src={item.thumbnail} alt="" className="size-10 rounded-xs object-cover" />
                        <span className="min-w-0">
                            <span className="block max-w-36 truncate text-sm font-medium text-ink" title={item.name}>
                                {item.name}
                            </span>
                            <span className="block text-xs text-gray-600">{note(item)}</span>
                        </span>
                    </button>
                    <Button
                        variant="remove"
                        size="icon"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => onRemove(item.id)}
                    >
                        <X className="size-4" weight="bold" aria-hidden />
                    </Button>
                </li>
            ))}
        </ul>
    );
}
