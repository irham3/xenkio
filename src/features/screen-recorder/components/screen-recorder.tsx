'use client'

import { useState } from 'react'
import {
    Microphone,
    SpeakerHigh,
    SlidersHorizontal,
    Record,
    Pause,
    Stop,
    Play,
    DownloadSimple,
    ArrowCounterClockwise,
    WarningCircle,
    Clock,
    FilmStrip,
    CaretDown,
    CaretUp,
} from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { formatDuration, formatSize } from '@/features/sound-recorder/lib/format'
import { useScreenRecorder, DEFAULT_SETTINGS, type RecordingSettings } from '../hooks/use-screen-recorder'

// ─── Quality options ───
const QUALITY_OPTIONS = [
    { value: 'low', label: 'Low', desc: '1 Mbps' },
    { value: 'medium', label: 'Medium', desc: '2.5 Mbps' },
    { value: 'high', label: 'High', desc: '5 Mbps' },
] as const

// ─── Format options ───
const FORMAT_OPTIONS = [
    { value: 'webm', label: 'WebM' },
    { value: 'mp4', label: 'MP4' },
] as const

// ─── Status badge ───
function StatusBadge({ status }: { status: 'recording' | 'paused' }) {
    const config = {
        recording: { label: 'Recording', color: 'bg-error-50 text-error-600' },
        paused: { label: 'Paused', color: 'bg-accent-50 text-accent-700' },
    }
    const { label, color } = config[status]
    return (
        <span
            role="status"
            className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                color
            )}
        >
            {status === 'recording' && (
                <span className="w-1.5 h-1.5 bg-error-500 rounded-full" />
            )}
            {label}
        </span>
    )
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
    } = useScreenRecorder()

    const [settings, setSettings] = useState<RecordingSettings>(DEFAULT_SETTINGS)
    const [showAdvanced, setShowAdvanced] = useState(false)
    const [downloaded, setDownloaded] = useState(false)

    const handleDownload = (): void => {
        downloadRecording()
        setDownloaded(true)
    }

    const handleReset = (): void => {
        if (!downloaded && !window.confirm('Discard this recording? It has not been downloaded.')) return
        setDownloaded(false)
        resetRecording()
    }

    // ─── Idle / Settings View ───
    if (status === 'idle' || status === 'starting') {
        return (
            <div className="mx-auto w-full max-w-3xl space-y-6">
                {/* Start area */}
                <div className="panel overflow-hidden">
                    <div className="p-6 md:p-10 flex flex-col items-center text-center">
                        {/* Audio toggles */}
                        <div className="flex flex-col sm:flex-row gap-3 mb-6 w-full max-w-sm">
                            <button
                                type="button"
                                aria-pressed={settings.includeAudio}
                                onClick={() =>
                                    setSettings((s) => ({
                                        ...s,
                                        includeAudio: !s.includeAudio,
                                    }))
                                }
                                className={cn(
                                    'flex-1 flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors',
                                    settings.includeAudio
                                        ? 'bg-ink text-white'
                                        : 'bg-washi-deep text-ink hover:bg-primary-100'
                                )}
                            >
                                <Microphone className="w-4 h-4" />
                                Microphone
                            </button>
                            <button
                                type="button"
                                aria-pressed={settings.includeSystemAudio}
                                onClick={() =>
                                    setSettings((s) => ({
                                        ...s,
                                        includeSystemAudio: !s.includeSystemAudio,
                                    }))
                                }
                                className={cn(
                                    'flex-1 flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors',
                                    settings.includeSystemAudio
                                        ? 'bg-ink text-white'
                                        : 'bg-washi-deep text-ink hover:bg-primary-100'
                                )}
                            >
                                <SpeakerHigh className="w-4 h-4" />
                                System audio
                            </button>
                        </div>

                        {/* Start button */}
                        <button
                            type="button"
                            onClick={() => startRecording(settings)}
                            disabled={status === 'starting'}
                            className="btn-primary w-full max-w-sm"
                        >
                            <Record className="w-4 h-4 text-error-500" weight="fill" />
                            {status === 'starting' ? 'Waiting for permission' : 'Start recording'}
                        </button>

                        {/* Advanced settings */}
                        <button
                            type="button"
                            aria-expanded={showAdvanced}
                            onClick={() => setShowAdvanced(!showAdvanced)}
                            className="mt-3 inline-flex min-h-11 items-center gap-1 px-3 text-sm text-gray-600 hover:text-ink transition-colors"
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            Advanced settings
                            {showAdvanced ? (
                                <CaretUp className="w-3.5 h-3.5" />
                            ) : (
                                <CaretDown className="w-3.5 h-3.5" />
                            )}
                        </button>
                    </div>

                    {/* Advanced settings panel */}
                    {showAdvanced && (
                        <div className="border-t border-gray-200 px-5 py-5 sm:px-8">
                            <div className="max-w-sm mx-auto space-y-4">
                                {/* Format */}
                                <div>
                                    <p className="text-xs font-medium text-gray-600 mb-2">
                                        Output format
                                    </p>
                                    <div className="flex gap-2">
                                        {FORMAT_OPTIONS.map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                aria-pressed={settings.format === opt.value}
                                                onClick={() =>
                                                    setSettings((s) => ({
                                                        ...s,
                                                        format: opt.value,
                                                    }))
                                                }
                                                className={cn(
                                                    'flex-1 min-h-11 rounded-full px-3 text-sm font-medium transition-colors',
                                                    settings.format === opt.value
                                                        ? 'bg-ink text-white'
                                                        : 'bg-washi-deep text-ink hover:bg-primary-100'
                                                )}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                {/* Quality */}
                                <div>
                                    <p className="text-xs font-medium text-gray-600 mb-2">
                                        Video quality
                                    </p>
                                    <div className="flex gap-2">
                                        {QUALITY_OPTIONS.map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                aria-pressed={settings.quality === opt.value}
                                                onClick={() =>
                                                    setSettings((s) => ({
                                                        ...s,
                                                        quality: opt.value,
                                                    }))
                                                }
                                                className={cn(
                                                    'flex-1 min-h-11 rounded-2xl px-3 py-1.5 text-center text-sm transition-colors',
                                                    settings.quality === opt.value
                                                        ? 'bg-ink text-white'
                                                        : 'bg-washi-deep text-ink hover:bg-primary-100'
                                                )}
                                            >
                                                <span className="block text-sm font-medium">
                                                    {opt.label}
                                                </span>
                                                <span className="block font-mono text-xs mt-0.5 opacity-70">
                                                    {opt.desc}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Error */}
                {error && (
                    <div role="alert" className="flex items-start gap-3 p-4 rounded-xl bg-error-50">
                        <WarningCircle className="w-5 h-5 text-error-500 mt-0.5 shrink-0" />
                        <p className="text-sm text-error-600">{error}</p>
                    </div>
                )}
            </div>
        )
    }

    // ─── Recording / Paused View ───
    if (status === 'recording' || status === 'paused') {
        return (
            <div className="mx-auto w-full max-w-3xl space-y-6">
                <div className="panel overflow-hidden">
                    <div className="p-6 md:p-10 flex flex-col items-center text-center">
                        {/* Recording indicator */}
                        <div className="mb-6">
                            <div
                                className={cn(
                                    'w-20 h-20 rounded-full flex items-center justify-center',
                                    status === 'recording'
                                        ? 'bg-error-50 ring-4 ring-error-500/20'
                                        : 'bg-amber-50 ring-4 ring-amber-100'
                                )}
                            >
                                {status === 'recording' ? (
                                    <div className="w-6 h-6 bg-error-500 rounded-full" />
                                ) : (
                                    <Pause className="w-7 h-7 text-amber-600" />
                                )}
                            </div>
                        </div>

                        {/* Timer */}
                        <div className="mb-2">
                            <StatusBadge status={status} />
                        </div>
                        <p className="text-4xl font-mono font-semibold text-ink mb-8">
                            {formatDuration(duration)}
                        </p>

                        {/* Controls */}
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            {status === 'recording' ? (
                                <button
                                    onClick={pauseRecording}
                                    className="btn-secondary text-sm"
                                >
                                    <Pause className="w-4 h-4" />
                                    Pause
                                </button>
                            ) : (
                                <button
                                    onClick={resumeRecording}
                                    className="btn-secondary text-sm"
                                >
                                    <Play className="w-4 h-4" />
                                    Resume
                                </button>
                            )}
                            <button
                                onClick={stopRecording}
                                className="btn-primary text-sm"
                            >
                                <Stop className="w-4 h-4" weight="fill" />
                                Stop recording
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // ─── Result View ───
    if (status === 'stopped' && result) {
        return (
            <div className="mx-auto w-full max-w-3xl space-y-6">
                {error && <p role="alert" className="text-sm text-error-600">{error}</p>}

                {/* Video preview */}
                <div className="panel overflow-hidden">
                    <div className="bg-ink relative">
                        <video
                            src={result.url}
                            controls
                            className="w-full max-h-[480px] object-contain"
                        />
                    </div>

                    {/* Info bar */}
                    <div className="p-4 border-t border-gray-200 flex flex-wrap items-center gap-4 text-sm text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                            <FilmStrip className="w-4 h-4 text-gray-500" />
                            {result.format.toUpperCase()}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-gray-500" />
                            {formatDuration(result.duration)}
                        </span>
                        <span className="font-mono text-gray-600">
                            {formatSize(result.size)}
                        </span>
                    </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <button
                        onClick={handleDownload}
                        className="btn-primary flex-1 text-sm"
                    >
                        <DownloadSimple className="w-4 h-4" />
                        Download recording
                    </button>
                    <button
                        onClick={handleReset}
                        className="btn-secondary text-sm"
                    >
                        <ArrowCounterClockwise className="w-4 h-4" />
                        New recording
                    </button>
                </div>
            </div>
        )
    }

    return null
}
