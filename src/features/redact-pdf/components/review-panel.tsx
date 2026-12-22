'use client';

import { useId } from 'react';
import { Check, Trash, X } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { RedactPdfApi } from '../hooks/use-redact-pdf';
import type { RedactBox } from '../types';

const byPage = (boxes: RedactBox[]) => {
    const groups = new Map<number, RedactBox[]>();
    for (const box of [...boxes].sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x)) {
        groups.set(box.page, [...(groups.get(box.page) ?? []), box]);
    }
    return [...groups.entries()];
};

const iconButton =
    'grid size-11 shrink-0 place-items-center rounded-full text-gray-700 hover:bg-washi-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export function ReviewPanel({ api, onGoTo }: { api: RedactPdfApi; onGoTo: (page: number, id?: string) => void }) {
    const headingId = useId();
    const { candidates, boxes, selectedId } = api;

    return (
        <section className="space-y-4 border-b border-dashed border-gray-300 pb-5" aria-labelledby={headingId}>
            <h2 className="text-xl font-semibold text-ink" id={headingId}>
                Check the boxes
            </h2>

            {candidates.length > 0 && (
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-medium text-ink">
                            Found, waiting for you{' '}
                            <span className="text-gray-600 tabular-nums">{candidates.length}</span>
                        </h3>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => api.accept(candidates.map((c) => c.id))}
                            >
                                Redact all
                            </button>
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => api.reject(candidates.map((c) => c.id))}
                            >
                                Skip all
                            </button>
                        </div>
                    </div>
                    <ul className="max-h-72 overflow-y-auto overscroll-contain">
                        {[...candidates]
                            .sort((a, b) => a.page - b.page || a.y - b.y)
                            .map((candidate) => (
                                <li
                                    key={candidate.id}
                                    className={cn(
                                        'flex items-center gap-1 border-b border-dashed border-gray-300 py-1',
                                        candidate.id === selectedId && 'bg-washi-deep',
                                    )}
                                >
                                    <button
                                        type="button"
                                        onClick={() => onGoTo(candidate.page, candidate.id)}
                                        className="min-h-11 min-w-0 flex-1 rounded-lg px-2 text-left hover:bg-washi-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                    >
                                        <span className="block truncate font-mono text-ink">{candidate.text}</span>
                                        <span className="text-[0.9375rem] text-gray-600">
                                            Page {candidate.page + 1}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Redact ${candidate.text} on page ${candidate.page + 1}`}
                                        className={iconButton}
                                        onClick={() => api.accept([candidate.id])}
                                    >
                                        <Check className="size-4" weight="bold" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Skip ${candidate.text} on page ${candidate.page + 1}`}
                                        className={iconButton}
                                        onClick={() => api.reject([candidate.id])}
                                    >
                                        <X className="size-4" weight="bold" aria-hidden="true" />
                                    </button>
                                </li>
                            ))}
                    </ul>
                </div>
            )}

            {boxes.length === 0 ? (
                candidates.length === 0 && (
                    <p className="text-gray-700">
                        No boxes yet. Drag on the page to cover something, or find text above.
                    </p>
                )
            ) : (
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="font-medium text-ink">
                            Will be redacted <span className="text-gray-600 tabular-nums">{boxes.length}</span>
                        </h3>
                        <button
                            type="button"
                            className="link-action"
                            onClick={() => {
                                const count = boxes.length;
                                api.clearBoxes();
                                toast(`Removed ${count} ${count === 1 ? 'box' : 'boxes'}`, {
                                    action: { label: 'Undo', onClick: api.undo },
                                });
                            }}
                        >
                            Remove all
                        </button>
                    </div>
                    <ul className="max-h-80 overflow-y-auto overscroll-contain">
                        {byPage(boxes).map(([page, group]) => (
                            <li key={page} className="border-b border-dashed border-gray-300 py-1">
                                <button
                                    type="button"
                                    onClick={() => onGoTo(page)}
                                    className="min-h-11 w-full rounded-lg px-2 text-left font-medium text-ink hover:bg-washi-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                >
                                    Page {page + 1}{' '}
                                    <span className="font-normal text-gray-600">
                                        {group.length} {group.length === 1 ? 'box' : 'boxes'}
                                    </span>
                                </button>
                                <ul>
                                    {group.map((box) => (
                                        <li
                                            key={box.id}
                                            className={cn(
                                                'flex items-center gap-1 pl-2',
                                                box.id === selectedId && 'rounded-lg bg-washi-deep',
                                            )}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => onGoTo(page, box.id)}
                                                className="min-h-11 min-w-0 flex-1 truncate rounded-lg px-2 text-left text-gray-700 hover:bg-washi-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                            >
                                                {box.text ? <span className="font-mono">{box.text}</span> : 'Drawn box'}
                                            </button>
                                            <button
                                                type="button"
                                                aria-label={`Remove box${box.text ? ` over ${box.text}` : ''} on page ${page + 1}`}
                                                className={iconButton}
                                                onClick={() => api.removeBox(box.id)}
                                            >
                                                <Trash className="size-4" weight="bold" aria-hidden="true" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}
