'use client';

import { memo } from 'react';
import { Play } from '@phosphor-icons/react/dist/ssr';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Meeting } from '../hooks/use-meeting';
import { clock } from '../lib/export';
import type { Segment } from '../types';

interface RowProps {
    segment: Segment;
    text: string;
    speaker: string;
    names: Record<string, string>;
    /** Speakers that appear in the transcript. */
    used: string;
    active: boolean;
    onPlay: (start: number) => void;
    onEdit: Meeting['editSegment'];
}

const Row = memo(function Row({ segment, text, speaker, names, used, active, onPlay, onEdit }: RowProps) {
    return (
        <li
            id={`segment-${segment.id}`}
            className={cn(
                'flex flex-wrap items-start gap-2 rounded-xl border border-transparent p-2 sm:flex-nowrap',
                active && 'border-brand bg-primary-50',
            )}
        >
            <button
                type="button"
                onClick={() => onPlay(segment.start)}
                className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm tabular-nums text-gray-700 hover:bg-washi-deep"
                aria-label={`Play from ${clock(segment.start)}`}
            >
                <Play className="size-3.5" weight="bold" aria-hidden="true" />
                {clock(segment.start)}
            </button>
            <select
                value={speaker}
                onChange={(event) => onEdit(segment.id, { speaker: event.target.value })}
                aria-label={`Speaker at ${clock(segment.start)}`}
                className="h-9 w-32 shrink-0 rounded-lg border border-gray-300 bg-surface px-2 text-sm font-medium text-ink"
            >
                {Object.entries(names)
                    .filter(([key]) => used.split(',').includes(key) || key.startsWith('voice-'))
                    .map(([key, name]) => (
                        <option key={key} value={key}>
                            {name}
                        </option>
                    ))}
            </select>
            {/* The hidden copy sizes the box, as not every browser can grow a textarea itself. */}
            <div className="grid w-full min-w-0 text-sm leading-relaxed">
                <span
                    aria-hidden="true"
                    className="invisible col-start-1 row-start-1 border px-2 py-1.5 break-words whitespace-pre-wrap"
                >
                    {text}{' '}
                </span>
                <textarea
                    value={text}
                    onChange={(event) => onEdit(segment.id, { text: event.target.value })}
                    aria-label={`Text at ${clock(segment.start)}`}
                    rows={1}
                    className="col-start-1 row-start-1 min-h-9 resize-none overflow-hidden rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-ink hover:border-gray-300 focus:border-ink"
                />
            </div>
        </li>
    );
});

interface TranscriptViewProps {
    meeting: Meeting;
    activeId: number | null;
    onPlay: (start: number) => void;
}

export function TranscriptView({ meeting, activeId, onPlay }: TranscriptViewProps) {
    const { segments, names } = meeting;
    const used = [...new Set(segments.map((s) => s.speaker))];

    return (
        <div className="space-y-5">
            <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Speaker names</legend>
                <div className="flex flex-wrap gap-2">
                    {used.map((key) => (
                        <Input
                            key={key}
                            value={names[key] ?? ''}
                            onChange={(event) => meeting.renameSpeaker(key, event.target.value)}
                            aria-label={`Name for ${key}`}
                            className="w-40"
                        />
                    ))}
                </div>
            </fieldset>
            <ol className="max-h-[32rem] space-y-1 overflow-y-auto">
                {segments.map((segment) => (
                    <Row
                        key={segment.id}
                        segment={segment}
                        text={segment.text}
                        speaker={segment.speaker}
                        names={names}
                        used={used.join(',')}
                        active={segment.id === activeId}
                        onPlay={onPlay}
                        onEdit={meeting.editSegment}
                    />
                ))}
            </ol>
        </div>
    );
}
