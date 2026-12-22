'use client';

import type { ReactNode } from 'react';
import { Trash } from '@phosphor-icons/react/dist/ssr';
import { FilePreview } from '@/components/tools/file-preview';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { BatchItem } from '@/hooks/use-batch';
import { cn } from '@/lib/utils';

function sizeLabel(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

interface BatchListProps<R> {
    items: BatchItem<R>[];
    /** What to show for a finished file: a summary and its download button. */
    renderDone: (item: BatchItem<R>) => ReactNode;
    onRemove: (id: string) => void;
    onRetry: (id: string) => void;
    onCancel: (id: string) => void;
    /** Leave out where the page's Start over does the same. */
    onClear?: () => void;
    /** Shown once at least two files are done. */
    onDownloadAll?: () => void;
    downloadAllLabel?: string;
}

export function BatchList<R>({
    items,
    renderDone,
    onRemove,
    onRetry,
    onCancel,
    onClear,
    onDownloadAll,
    downloadAllLabel = 'Download all (ZIP)',
}: BatchListProps<R>) {
    if (items.length === 0) return null;
    const doneCount = items.filter((item) => item.status === 'done').length;

    return (
        <section aria-label="Files" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-lg font-semibold text-ink" aria-live="polite">
                    {doneCount} of {items.length} done
                </p>
                <div className="flex flex-wrap gap-2">
                    {onDownloadAll && doneCount > 1 && (
                        <Button size="sm" className="pointer-coarse:h-11" onClick={onDownloadAll}>
                            {downloadAllLabel}
                        </Button>
                    )}
                    {onClear && (
                        <Button size="sm" className="pointer-coarse:h-11" variant="outline" onClick={onClear}>
                            Clear all
                        </Button>
                    )}
                </div>
            </div>
            <ul className="divide-y divide-dashed divide-gray-300 border-y border-dashed border-gray-300">
                {items.map((item) => (
                    <li key={item.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-2 py-3 sm:pr-14">
                        <FilePreview file={item.file} name={item.file.name} />
                        <div className="min-w-0 flex-1 basis-0 pr-11 sm:basis-48 sm:pr-0">
                            <p className="truncate font-medium text-ink" title={item.file.name}>
                                {item.file.name}
                            </p>
                            <p className="text-[0.9375rem] text-gray-600">{sizeLabel(item.file.size)}</p>
                        </div>
                        {/* The result must not be squeezed: on phones it takes a full line, and on wider screens a finished
                            result with two buttons moves below the file name. */}
                        <div
                            className={cn(
                                'flex min-w-0 flex-1 basis-56 items-center gap-3 max-sm:basis-full',
                                item.status === 'done' &&
                                    'max-sm:flex-wrap max-sm:[&>:first-child]:basis-full sm:has-[>button~button]:order-last sm:has-[>button~button]:basis-full',
                            )}
                        >
                            {item.status === 'idle' && <span className="text-[0.9375rem] text-gray-600">Ready</span>}
                            {item.status === 'queued' && (
                                <span className="text-[0.9375rem] text-gray-600">Waiting</span>
                            )}
                            {item.status === 'processing' && (
                                <>
                                    <Progress value={item.progress} className="h-2 flex-1" />
                                    <span className="w-11 text-right text-[0.9375rem] tabular-nums text-gray-600">
                                        {item.progress}%
                                    </span>
                                </>
                            )}
                            {item.status === 'done' && renderDone(item)}
                            {item.status === 'error' && (
                                <span className="text-[0.9375rem] text-red-700">{item.error}</span>
                            )}
                            {item.status === 'cancelled' && (
                                <span className="text-[0.9375rem] text-gray-600">Cancelled</span>
                            )}
                        </div>
                        {(item.status === 'queued' || item.status === 'processing') && (
                            <Button
                                size="sm"
                                className="pointer-coarse:h-11"
                                variant="outline"
                                onClick={() => onCancel(item.id)}
                            >
                                Cancel
                            </Button>
                        )}
                        {(item.status === 'error' || item.status === 'cancelled') && (
                            <Button
                                size="sm"
                                className="pointer-coarse:h-11"
                                variant="outline"
                                onClick={() => onRetry(item.id)}
                            >
                                Try again
                            </Button>
                        )}
                        <Button
                            size="icon"
                            variant="remove"
                            className="absolute top-2 right-0"
                            aria-label={`Remove ${item.file.name}`}
                            title="Remove"
                            onClick={() => onRemove(item.id)}
                        >
                            <Trash className="size-5" weight="bold" aria-hidden />
                        </Button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
