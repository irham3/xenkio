'use client';

import { Button } from '@/components/ui/button';
import type { BusyState } from '../hooks/use-audio-editor';

/** Progress of slow work with a way to stop it. */
export function BusyBar({ busy, onCancel }: { busy: BusyState; onCancel: () => void }) {
    const percent = busy.progress === null ? null : Math.round(busy.progress * 100);
    const label = busy.engineLoading ? 'Downloading the audio engine (about 7\u00a0MB, only once)' : busy.label;
    return (
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-surface p-3">
            <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate text-ink" role="status">
                        {label}
                    </span>
                    {percent !== null && !busy.engineLoading && (
                        <span className="font-mono text-xs tabular-nums text-gray-600">{percent}%</span>
                    )}
                </div>
                <div
                    className="h-1.5 overflow-hidden rounded-full bg-washi-deep"
                    role="progressbar"
                    aria-label={label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent ?? undefined}
                >
                    <div
                        className={
                            percent === null || busy.engineLoading
                                ? 'h-full w-full animate-pulse rounded-full bg-solid opacity-40 motion-reduce:animate-none'
                                : 'h-full rounded-full bg-solid transition-[width] duration-200 motion-reduce:transition-none'
                        }
                        style={percent === null || busy.engineLoading ? undefined : { width: `${percent}%` }}
                    />
                </div>
            </div>
            <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
            </Button>
        </div>
    );
}
