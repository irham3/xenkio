'use client';

import { X } from '@phosphor-icons/react/dist/ssr';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Busy, EngineState, Notice } from '../hooks/use-studio';

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Download progress of the engine, shown once on first use. */
export function EngineProgressLine({ state }: { state: EngineState }) {
    if (state.status !== 'loading') return null;
    const { loaded, total } = state.progress;
    const percent = total ? Math.min(100, Math.round((loaded / total) * 100)) : null;
    return (
        <div className="space-y-2" role="status">
            <p className="text-sm text-gray-700">
                Downloading the data engine{' '}
                <span className="font-mono tabular-nums">
                    {megabytes(loaded)}
                    {total ? ` of ${megabytes(total)}` : ''}
                </span>
                . The browser keeps it for next time.
            </p>
            <div
                role="progressbar"
                aria-label="Data engine download"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent ?? undefined}
                className="h-2 w-full overflow-hidden rounded-full bg-gray-100"
            >
                <div className="h-full bg-solid transition-[width]" style={{ width: `${percent ?? 8}%` }} />
            </div>
        </div>
    );
}

/** What the tool is doing right now, how long it has taken and a way to stop it. */
export function BusyLine({ busy, onCancel }: { busy: Busy | null; onCancel: () => void }) {
    const [now, setNow] = useState(0);
    useEffect(() => {
        if (!busy) return;
        const tick = () => setNow(performance.now());
        tick();
        const timer = window.setInterval(tick, 200);
        return () => window.clearInterval(timer);
    }, [busy]);

    const elapsed = busy ? (now - busy.started) / 1000 : 0;
    // Quick steps finish before the line would flash on screen.
    if (!busy || elapsed < 0.4) return null;
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-washi-deep px-4 py-2" role="status">
            <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm text-ink">
                    {busy.label}
                    <span className="font-mono tabular-nums text-gray-600">
                        {' · '}
                        {elapsed.toFixed(1)} s{busy.rows !== undefined ? ` · ${busy.rows.toLocaleString()} rows` : ''}
                    </span>
                </p>
                <div className="h-1 w-full overflow-hidden rounded-full bg-gray-200" aria-hidden="true">
                    <div className="busy-sweep h-full w-1/3 rounded-full bg-solid" />
                </div>
            </div>
            <Button variant="outline" size="sm" onClick={onCancel} className="min-h-11 sm:min-h-9">
                Cancel
            </Button>
        </div>
    );
}

export function NoticeLine({ notice, onDismiss }: { notice: Notice | null; onDismiss: () => void }) {
    if (!notice) return null;
    const error = notice.tone === 'error';
    return (
        <div
            role={error ? 'alert' : 'status'}
            className={cn(
                'flex items-start gap-3 rounded-lg border px-4 py-3 text-sm',
                error ? 'border-red-200 bg-red-50 text-red-900' : 'border-gray-200 bg-surface text-ink',
            )}
        >
            <div className="min-w-0 flex-1 space-y-1">
                <p className="font-medium">{notice.text}</p>
                {notice.hint && <p className={error ? 'text-red-800' : 'text-gray-600'}>{notice.hint}</p>}
            </div>
            <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss message"
                className="-m-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-washi-deep focus-visible:outline-2 focus-visible:outline-primary"
            >
                <X weight="bold" className="size-4" aria-hidden="true" />
            </button>
        </div>
    );
}
