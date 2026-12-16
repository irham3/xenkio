'use client';

import { memo } from 'react';
import { Trash } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import type { Cue } from '../lib/cues';

interface CueListProps {
    cues: Cue[];
    /** Index of the caption on screen, highlighted as the video plays. */
    active: number;
    onSeek: (time: number) => void;
    onEdit: (index: number, patch: Partial<Cue>) => void;
    onRemove: (index: number) => void;
}

const clock = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${(seconds - minutes * 60).toFixed(1).padStart(4, '0')}`;
};

const timeInput =
    'h-9 w-20 rounded-md border border-gray-300 bg-surface px-2 font-mono text-xs tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary';

const CueRow = memo(function CueRow({
    cue,
    index,
    active,
    onSeek,
    onEdit,
    onRemove,
}: { cue: Cue; index: number; active: boolean } & Omit<CueListProps, 'cues' | 'active'>) {
    const setTime = (key: 'start' | 'end') => (value: string) => {
        const seconds = Number(value);
        if (Number.isFinite(seconds) && seconds >= 0) onEdit(index, { [key]: seconds });
    };
    return (
        <li
            className={cn(
                'space-y-2 rounded-lg border p-3 transition-colors',
                active ? 'border-ink bg-washi-deep' : 'border-gray-200 bg-surface',
            )}
        >
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => onSeek(cue.start)}
                    className="min-h-9 rounded-md px-2 font-mono text-xs tabular-nums text-primary-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                    aria-label={`Play from ${clock(cue.start)}`}
                >
                    {clock(cue.start)}
                </button>
                <label className="sr-only" htmlFor={`cue-${index}-start`}>
                    Caption {index + 1} start, seconds
                </label>
                <input
                    id={`cue-${index}-start`}
                    type="number"
                    min={0}
                    step={0.1}
                    inputMode="decimal"
                    value={Number(cue.start.toFixed(2))}
                    onChange={(event) => setTime('start')(event.target.value)}
                    className={timeInput}
                />
                <span aria-hidden="true" className="text-xs text-gray-500">
                    to
                </span>
                <label className="sr-only" htmlFor={`cue-${index}-end`}>
                    Caption {index + 1} end, seconds
                </label>
                <input
                    id={`cue-${index}-end`}
                    type="number"
                    min={0}
                    step={0.1}
                    inputMode="decimal"
                    value={Number(cue.end.toFixed(2))}
                    onChange={(event) => setTime('end')(event.target.value)}
                    className={timeInput}
                />
                <button
                    type="button"
                    onClick={() => onRemove(index)}
                    className="ml-auto grid size-9 place-items-center rounded-md text-error-600 hover:bg-washi-deep focus-visible:outline-2 focus-visible:outline-primary"
                    aria-label={`Delete caption ${index + 1}`}
                >
                    <Trash className="size-4" weight="bold" aria-hidden="true" />
                </button>
            </div>
            <label className="sr-only" htmlFor={`cue-${index}-text`}>
                Caption {index + 1} text
            </label>
            <textarea
                id={`cue-${index}-text`}
                value={cue.text}
                rows={Math.min(3, cue.text.split('\n').length + 1)}
                onChange={(event) => onEdit(index, { text: event.target.value })}
                className="field-sizing-content min-h-11 w-full resize-y rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
            />
        </li>
    );
});

/** Every caption with its times and text, editable; the one on screen is highlighted. */
export function CueList({ cues, active, onSeek, onEdit, onRemove }: CueListProps) {
    return (
        <ol className="max-h-[32rem] space-y-2 overflow-y-auto pr-1" aria-label="Captions">
            {cues.map((cue, index) => (
                <CueRow
                    key={index}
                    cue={cue}
                    index={index}
                    active={index === active}
                    onSeek={onSeek}
                    onEdit={onEdit}
                    onRemove={onRemove}
                />
            ))}
        </ol>
    );
}
