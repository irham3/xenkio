'use client';

import { useState, type ReactNode } from 'react';
import { Record } from '@phosphor-icons/react';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { Switch } from '@/components/ui/switch';
import { formatDuration, formatSize } from '@/features/sound-recorder/lib/format';
import { useScreenRecorder, DEFAULT_SETTINGS, type RecordingSettings } from '../hooks/use-screen-recorder';

const QUALITY_OPTIONS = [
    { value: 'low', label: 'Low, 1 Mbps' },
    { value: 'medium', label: 'Medium, 2.5 Mbps' },
    { value: 'high', label: 'High, 5 Mbps' },
] as const;

const FORMAT_OPTIONS = [
    { value: 'webm', label: 'WebM' },
    { value: 'mp4', label: 'MP4' },
] as const;

const AUDIO_OPTIONS = [
    { key: 'includeAudio', label: 'Microphone' },
    { key: 'includeSystemAudio', label: 'System audio' },
] as const;

/** The screen that is being recorded: a monitor with viewfinder corners. */
function Monitor({ children }: { children: ReactNode }) {
    return (
        <div className="mx-auto w-full max-w-3xl">
            <div className="theme-fixed relative flex aspect-video flex-col items-center justify-center gap-2 rounded-2xl border-[10px] border-[#26313d] bg-[#0b131c] p-4 text-center text-white">
                {[
                    'top-3 left-3 border-t-4 border-l-4',
                    'top-3 right-3 border-t-4 border-r-4',
                    'bottom-3 left-3 border-b-4 border-l-4',
                    'right-3 bottom-3 border-r-4 border-b-4',
                ].map((corner) => (
                    <span key={corner} aria-hidden="true" className={`absolute size-7 border-white/70 ${corner}`} />
                ))}
                {children}
            </div>
            <div aria-hidden="true" className="mx-auto h-5 w-24 bg-[#26313d]" />
            <div aria-hidden="true" className="mx-auto h-2 w-48 rounded-full bg-[#26313d]" />
        </div>
    );
}

// ─── Main component ───
export function ScreenRecorder() {
    const {
        status,
        duration,
        result,
        error,
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
        downloadRecording,
        resetRecording,
    } = useScreenRecorder();

    const [settings, setSettings] = useState<RecordingSettings>(DEFAULT_SETTINGS);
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
            <div className="space-y-6">
                <Monitor>
                    <button
                        type="button"
                        onClick={() => startRecording(settings)}
                        disabled={status === 'starting'}
                        className="inline-flex min-h-14 items-center gap-3 rounded-full bg-white px-7 text-lg font-semibold text-[#0a1a2a] disabled:opacity-70"
                    >
                        <Record aria-hidden="true" className="size-5 text-[#c42b1c]" weight="fill" />
                        {status === 'starting' ? 'Waiting for permission' : 'Start recording'}
                    </button>
                    <p className="text-white/80">You choose the screen, window or tab next</p>
                </Monitor>
                {error && <ErrorSlip>{error}</ErrorSlip>}
                <div className="flex flex-wrap justify-center gap-x-10 gap-y-3">
                    <fieldset>
                        <legend className="font-medium text-ink">Sound</legend>
                        <div className="flex flex-wrap gap-x-6">
                            {AUDIO_OPTIONS.map((option) => (
                                <label
                                    key={option.key}
                                    className="flex min-h-11 cursor-pointer items-center gap-2 text-ink"
                                >
                                    <Switch
                                        checked={settings[option.key]}
                                        onCheckedChange={(checked) =>
                                            setSettings((s) => ({ ...s, [option.key]: checked }))
                                        }
                                    />
                                    {option.label}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <Choices
                        legend="Output format"
                        showLegend
                        name="screen-format"
                        value={settings.format}
                        options={FORMAT_OPTIONS}
                        onChange={(format) => setSettings((s) => ({ ...s, format }))}
                    />
                    <Choices
                        legend="Video quality"
                        showLegend
                        name="screen-quality"
                        value={settings.quality}
                        options={QUALITY_OPTIONS}
                        onChange={(quality) => setSettings((s) => ({ ...s, quality }))}
                    />
                </div>
            </div>
        );
    }

    if (status === 'recording' || status === 'paused') {
        return (
            <div className="space-y-6">
                <Monitor>
                    <p role="status" className="flex items-center gap-2 text-lg font-semibold">
                        <span
                            aria-hidden="true"
                            className={`size-3 rounded-full ${status === 'recording' ? 'bg-[#ff5a47]' : 'bg-[#ffd257]'}`}
                        />
                        {status === 'recording' ? 'Recording' : 'Paused'}
                    </p>
                    <p className="font-mono text-5xl font-semibold tabular-nums sm:text-7xl">
                        {formatDuration(duration)}
                    </p>
                </Monitor>
                <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                        type="button"
                        onClick={status === 'recording' ? pauseRecording : resumeRecording}
                        className="btn-secondary"
                    >
                        {status === 'recording' ? 'Pause' : 'Resume'}
                    </button>
                    <button type="button" onClick={stopRecording} className="btn-primary">
                        Stop recording
                    </button>
                </div>
            </div>
        );
    }

    if (status === 'stopped' && result) {
        return (
            <div className="mx-auto max-w-3xl space-y-4">
                {error && <ErrorSlip>{error}</ErrorSlip>}
                <div className="theme-fixed rounded-2xl border-[10px] border-[#26313d] bg-[#0b131c]">
                    <video src={result.url} controls className="max-h-[480px] w-full object-contain" />
                </div>
                <p className="text-center text-gray-600">
                    {result.format.toUpperCase()} · {formatDuration(result.duration)} · {formatSize(result.size)}
                </p>
                <div className="flex flex-wrap justify-center gap-3">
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
