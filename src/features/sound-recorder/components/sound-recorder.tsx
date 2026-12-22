'use client';

import { useState, useEffect } from 'react';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { useSoundRecorder } from '../hooks/use-sound-recorder';
import { formatDuration, formatSize } from '../lib/format';
import { DEFAULT_SETTINGS } from '../types';
import type { RecorderSettings } from '../types';

const FORMAT_OPTIONS = [
    { value: 'webm', label: 'WebM, Opus codec' },
    { value: 'mp4', label: 'MP4, AAC codec' },
] as const;

const TAPE_SLOTS = 90;

/** The last few seconds of input level, 0 to 100 each, sampled while there is a stream to listen to. */
function useLevelHistory(stream: MediaStream | null): number[] {
    const [levels, setLevels] = useState<number[]>([]);

    useEffect(() => {
        if (!stream) return;
        // The meter is optional, so a browser without Web Audio just shows silence.
        if (typeof AudioContext === 'undefined') return;
        const context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        context.createMediaStreamSource(stream).connect(analyser);
        void context.resume();

        const data = new Uint8Array(analyser.frequencyBinCount);
        const timer = window.setInterval(() => {
            analyser.getByteFrequencyData(data);
            const average = data.reduce((sum, value) => sum + value, 0) / data.length;
            setLevels((all) => [...all, Math.min(100, (average / 128) * 100)].slice(-TAPE_SLOTS));
        }, 100);

        return () => {
            window.clearInterval(timer);
            void context.close();
        };
    }, [stream]);

    return levels;
}

/** A length of tape with the level drawn on it, newest on the right. */
function Tape({ levels }: { levels: number[] }) {
    const empty = TAPE_SLOTS - levels.length;
    return (
        <div className="theme-fixed w-full bg-[#3b2a20] py-2.5">
            <svg
                viewBox={`0 0 ${TAPE_SLOTS * 8} 120`}
                preserveAspectRatio="none"
                aria-hidden="true"
                className="block h-36 w-full bg-[#f3e6c9]"
            >
                <line x1="0" x2={TAPE_SLOTS * 8} y1="60" y2="60" stroke="#8a6d3b" strokeWidth="1.5" />
                {levels.map((level, index) => {
                    const height = Math.max(3, level * 1.1);
                    return (
                        <rect
                            key={index}
                            x={(empty + index) * 8 + 1.5}
                            y={60 - height / 2}
                            width="5"
                            height={height}
                            fill="#7a2e1f"
                        />
                    );
                })}
            </svg>
        </div>
    );
}

function LiveTape({ stream }: { stream: MediaStream | null }) {
    return <Tape levels={useLevelHistory(stream)} />;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function SoundRecorder() {
    const {
        status,
        duration,
        result,
        error,
        stream,
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
        downloadRecording,
        resetRecording,
    } = useSoundRecorder();

    const [settings, setSettings] = useState<RecorderSettings>(DEFAULT_SETTINGS);
    const [downloaded, setDownloaded] = useState(false);

    const handleDownload = (): void => {
        downloadRecording();
        setDownloaded(true);
    };

    const handleReset = (): void => {
        if (!downloaded && !window.confirm('Discard this recording? It has not been downloaded.')) return;
        setDownloaded(false);
        resetRecording();
    };

    if (status === 'idle' || status === 'starting') {
        return (
            <div className="space-y-5">
                <Tape levels={[]} />
                {error && <ErrorSlip>{error}</ErrorSlip>}
                <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
                    <button
                        type="button"
                        onClick={() => startRecording(settings)}
                        disabled={status === 'starting'}
                        className="btn-primary px-8 text-lg"
                    >
                        <span aria-hidden="true" className="size-3 rounded-full bg-[#ff5a47]" />
                        {status === 'starting' ? 'Waiting for permission' : 'Start recording'}
                    </button>
                    <Choices
                        legend="Output format"
                        showLegend
                        name="sound-format"
                        value={settings.format}
                        options={FORMAT_OPTIONS}
                        onChange={(format) => setSettings((s) => ({ ...s, format }))}
                    />
                </div>
            </div>
        );
    }

    if (status === 'recording' || status === 'paused') {
        return (
            <div className="space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <p role="status" className="flex items-center gap-2 text-lg font-semibold text-ink">
                        <span
                            aria-hidden="true"
                            className={`size-3 rounded-full ${status === 'recording' ? 'bg-error-500' : 'bg-amber-400'}`}
                        />
                        {status === 'recording' ? 'Recording' : 'Paused'}
                    </p>
                    <p className="font-mono text-5xl font-semibold text-ink tabular-nums">{formatDuration(duration)}</p>
                </div>
                <LiveTape stream={status === 'recording' ? stream : null} />
                <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={stopRecording} className="btn-primary">
                        Stop recording
                    </button>
                    <button
                        type="button"
                        onClick={status === 'recording' ? pauseRecording : resumeRecording}
                        className="btn-secondary"
                    >
                        {status === 'recording' ? 'Pause' : 'Resume'}
                    </button>
                </div>
            </div>
        );
    }

    if (status === 'stopped' && result) {
        return (
            <div className="max-w-3xl space-y-4">
                {error && <ErrorSlip>{error}</ErrorSlip>}
                <audio src={result.url} controls className="w-full" />
                <p className="text-gray-600">
                    {result.format.toUpperCase()} · {formatDuration(result.duration)} · {formatSize(result.size)}
                </p>
                <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={handleDownload} className="btn-primary">
                        Download recording
                    </button>
                    <button type="button" onClick={handleReset} className="btn-secondary">
                        New recording
                    </button>
                </div>
            </div>
        );
    }

    return null;
}
