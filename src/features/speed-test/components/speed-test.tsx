'use client';

import { ErrorSlip } from '@/components/tools/spread';
import { SpeedDial } from './speed-dial';
import { useSpeedTest } from '../hooks/use-speed-test';
import {
    formatSpeed,
    getSpeedRating,
    getPingRating,
    getJitterRating,
    DOWNLOAD_CAP_BYTES,
    UPLOAD_CAP_BYTES,
} from '../lib/speed-utils';
import type { SpeedTestPhase } from '../types';

// ─── Phase label ──────────────────────────────────────────────────────────────

function phaseLabel(phase: SpeedTestPhase): string {
    switch (phase) {
        case 'ping':
            return 'Measuring latency…';
        case 'download':
            return 'Testing download speed…';
        case 'upload':
            return 'Testing upload speed…';
        case 'complete':
            return 'Test complete';
        case 'error':
            return 'Test failed';
        default:
            return 'Ready to test';
    }
}

const formatNumber = (value: number) => (value >= 100 ? String(Math.round(value)) : value.toFixed(1));

export function SpeedTest() {
    const { state, runTest, reset } = useSpeedTest();
    const { phase, result, progress, liveValue } = state;

    const isRunning = phase === 'ping' || phase === 'download' || phase === 'upload';
    const isDone = phase === 'complete';
    const isError = phase === 'error';

    // The dial reads whatever is being measured, and rests on the download speed afterwards.
    const reading = phase === 'download' || phase === 'upload' || phase === 'ping' ? (liveValue ?? 0) : result.download;
    const unit = phase === 'ping' ? 'ms' : 'Mbps';
    const caption = phase === 'upload' ? 'Upload' : phase === 'ping' ? 'Ping' : 'Download';

    const figures = [
        { label: 'Download', value: formatSpeed(result.download), rating: getSpeedRating(result.download) },
        { label: 'Upload', value: formatSpeed(result.upload), rating: getSpeedRating(result.upload) },
        {
            label: 'Ping',
            value: result.ping !== null ? `${result.ping} ms` : 'Not yet',
            rating: getPingRating(result.ping),
        },
        {
            label: 'Jitter',
            value: result.jitter !== null ? `${result.jitter} ms` : 'Not yet',
            rating: getJitterRating(result.jitter),
        },
    ];

    return (
        <div className="grid gap-8 min-[54rem]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[54rem]:items-center">
            <div className="flex flex-col items-center text-center">
                <SpeedDial value={phase === 'ping' ? 0 : reading} />
                <p className="-mt-8 text-7xl leading-none font-semibold text-ink tabular-nums">
                    {reading === null ? '0' : formatNumber(reading)}
                </p>
                <p className="mt-1 text-lg text-gray-600">
                    {caption} in {unit}
                </p>
                <p role="status" className="mt-3 font-semibold text-ink">
                    {phaseLabel(phase)}
                    {isRunning && ` ${Math.round(progress)}%`}
                </p>
                <div className="mt-3">
                    {phase === 'idle' || isError ? (
                        <button type="button" onClick={runTest} className="btn-primary px-10 text-lg">
                            Start test
                        </button>
                    ) : (
                        <button type="button" onClick={reset} className="btn-secondary">
                            {isDone ? 'Test again' : 'Cancel'}
                        </button>
                    )}
                </div>
            </div>

            <div className="space-y-5">
                {isError && <ErrorSlip>{state.error}</ErrorSlip>}
                <dl className="divide-y divide-dashed divide-gray-300 border-y border-dashed border-gray-300">
                    {figures.map((figure) => (
                        <div key={figure.label} className="flex items-baseline gap-3 py-3">
                            <dt className="w-24 text-gray-600">{figure.label}</dt>
                            <dd className="flex-1 text-2xl font-semibold text-ink tabular-nums">{figure.value}</dd>
                            {figure.rating.label !== '—' && (
                                <dd className="font-semibold text-ink">{figure.rating.label}</dd>
                            )}
                        </div>
                    ))}
                </dl>
                <p className="text-[0.9375rem] text-pretty text-gray-600">
                    Test data goes to speed.cloudflare.com, which sees your IP address. Uses up to about{' '}
                    {DOWNLOAD_CAP_BYTES / 1_000_000} MB down and {UPLOAD_CAP_BYTES / 1_000_000} MB up, so avoid metered
                    connections.
                </p>
            </div>
        </div>
    );
}
