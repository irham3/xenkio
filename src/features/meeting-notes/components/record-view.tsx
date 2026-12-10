'use client';

import { useEffect, useRef } from 'react';
import { Pause, Play, Stop } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import type { Meeting } from '../hooks/use-meeting';
import { clock } from '../lib/export';

export function RecordView({ meeting, live }: { meeting: Meeting; live: boolean }) {
    const { phase, elapsed, level, segments, names, partial, liveStatus } = meeting;
    const paused = phase === 'paused';
    const end = useRef<HTMLLIElement>(null);
    const pending = !live ? 'text comes after you stop' : liveStatus ? 'waiting for the model' : 'writing…';

    useEffect(() => {
        end.current?.scrollIntoView({ block: 'nearest' });
    }, [segments.length, partial]);

    return (
        <section className="panel mx-auto max-w-3xl" aria-label="Recording">
            <div className="flex flex-wrap items-center gap-4 border-b border-gray-200 p-5">
                <p className="text-3xl font-semibold tabular-nums text-ink">{clock(elapsed)}</p>
                <div className="min-w-32 flex-1">
                    <p className="text-sm font-medium text-ink" role="status">
                        {phase === 'starting' ? 'Waiting for permission…' : paused ? 'Paused' : 'Recording'}
                    </p>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-washi-deep" aria-hidden="true">
                        <div
                            className="h-full origin-left rounded-full bg-success-600 transition-transform duration-150 motion-reduce:transition-none"
                            style={{ transform: `scaleX(${paused ? 0 : Math.min(1, Math.sqrt(level))})` }}
                        />
                    </div>
                </div>
                <Button variant="outline" onClick={meeting.togglePause} disabled={phase === 'starting'}>
                    {paused ? (
                        <Play className="mr-2 size-4" weight="bold" />
                    ) : (
                        <Pause className="mr-2 size-4" weight="bold" />
                    )}
                    {paused ? 'Resume' : 'Pause'}
                </Button>
                <Button onClick={meeting.stop} disabled={phase === 'starting'} className="bg-danger hover:bg-danger/90">
                    <Stop className="mr-2 size-4" weight="bold" />
                    Stop
                </Button>
            </div>

            <div className="max-h-[26rem] min-h-64 overflow-y-auto p-5">
                {liveStatus && (
                    <p role="status" className="mb-3 text-sm text-gray-600">
                        {liveStatus}
                    </p>
                )}
                {segments.length === 0 && !partial && !liveStatus && (
                    <p className="text-sm text-gray-600">
                        {live
                            ? 'Text appears here after each sentence. Start talking.'
                            : 'Live text is off. The transcript is written after you stop.'}
                    </p>
                )}
                <ol className="space-y-2" aria-live="polite">
                    {segments.map((segment) => (
                        <li key={segment.id} className="flex gap-3 text-sm">
                            <span className="w-12 shrink-0 tabular-nums text-gray-600">{clock(segment.start)}</span>
                            <p className="min-w-0 text-ink">
                                <span className="font-semibold">{names[segment.speaker]}: </span>
                                {segment.text || <span className="text-gray-600">{pending}</span>}
                            </p>
                        </li>
                    ))}
                    {partial && <li className="pl-15 text-sm text-gray-600">{partial}</li>}
                    <li ref={end} aria-hidden="true" />
                </ol>
            </div>
        </section>
    );
}
