'use client'

import { useState } from 'react'
import {
    Monitor,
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
        recording: { label: 'Recording', color: 'bg-red-50 text-red-600' },
        paused: { label: 'Paused', color: 'bg-amber-50 text-amber-600' },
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
                <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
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
            <div className="space-y-6">
                {/* Start area */}
                <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                    <div className="p-8 md:p-12 flex flex-col items-center text-center">
                        <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-5">
                            <Monitor className="w-8 h-8 text-primary-600" aria-hidden />
                        </div>
                        <h2 className="text-lg font-semibold text-gray-900 mb-1">
                            Record Your Screen
                        </h2>
                        <p className="text-sm text-gray-500 mb-8 max-w-md">
                            Capture your entire screen, a window, or a browser tab. Everything is processed locally in your browser — nothing is uploaded.
                        </p>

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
                                    'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors',
                                    settings.includeAudio
                                        ? 'border-primary-300 bg-primary-50 text-primary-700'
                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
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
                                    'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors',
                                    settings.includeSystemAudio
                                        ? 'border-primary-300 bg-primary-50 text-primary-700'
                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                )}
                            >
                                <SpeakerHigh className="w-4 h-4" />
                                System Audio
                            </button>
                        </div>

                        {/* Start button */}
                        <button
                            type="button"
                            onClick={() => startRecording(settings)}
                            disabled={status === 'starting'}
                            className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-red-600 text-white font-medium text-sm hover:bg-red-700 transition-colors shadow-sm disabled:opacity-60"
                        >
                            <Record className="w-4 h-4" weight="fill" />
                            {status === 'starting' ? 'Waiting for permission' : 'Start Recording'}
                        </button>

                        {/* Advanced settings */}
                        <button
                            type="button"
                            aria-expanded={showAdvanced}
                            onClick={() => setShowAdvanced(!showAdvanced)}
                            className="mt-4 inline-flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            Advanced Settings
                            {showAdvanced ? (
                                <CaretUp className="w-3.5 h-3.5" />
                            ) : (
                                <CaretDown className="w-3.5 h-3.5" />
                            )}
                        </button>
                    </div>

                    {/* Advanced settings panel */}
                    {showAdvanced && (
                        <div className="border-t border-gray-100 bg-gray-50/50 px-8 py-5">
                            <div className="max-w-sm mx-auto space-y-4">
                                {/* Format */}
                                <div>
                                    <p className="text-xs font-medium text-gray-600 mb-2">
                                        Output Format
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
                                                    'flex-1 px-3 py-2 rounded-lg border text-sm font-medium transition-colors',
                                                    settings.format === opt.value
                                                        ? 'border-primary-300 bg-primary-50 text-primary-700'
                                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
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
                                        Video Quality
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
                                                    'flex-1 px-3 py-2 rounded-lg border text-sm transition-colors text-center',
                                                    settings.quality === opt.value
                                                        ? 'border-primary-300 bg-primary-50 text-primary-700 font-medium'
                                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                                )}
                                            >
                                                <span className="block text-sm font-medium">
                                                    {opt.label}
                                                </span>
                                                <span className="block text-[10px] mt-0.5 opacity-70">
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
                    <div role="alert" className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-100">
                        <WarningCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                        <p className="text-sm text-red-700">{error}</p>
                    </div>
                )}
            </div>
        )
    }

    // ─── Recording / Paused View ───
    if (status === 'recording' || status === 'paused') {
        return (
            <div className="space-y-6">
                <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                    <div className="p-8 md:p-12 flex flex-col items-center text-center">
                        {/* Recording indicator */}
                        <div className="mb-6">
                            <div
                                className={cn(
                                    'w-20 h-20 rounded-full flex items-center justify-center',
                                    status === 'recording'
                                        ? 'bg-red-50 ring-4 ring-red-100'
                                        : 'bg-amber-50 ring-4 ring-amber-100'
                                )}
                            >
                                {status === 'recording' ? (
                                    <div className="w-6 h-6 bg-red-500 rounded-full animate-pulse" />
                                ) : (
                                    <Pause className="w-7 h-7 text-amber-600" />
                                )}
                            </div>
                        </div>

                        {/* Timer */}
                        <div className="mb-2">
                            <StatusBadge status={status} />
                        </div>
                        <p className="text-4xl font-mono font-bold text-gray-900 tracking-wider mb-8">
                            {formatDuration(duration)}
                        </p>

                        {/* Controls */}
                        <div className="flex items-center gap-3">
                            {status === 'recording' ? (
                                <button
                                    onClick={pauseRecording}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-gray-200 text-gray-700 font-medium text-sm hover:bg-gray-50 transition-colors"
                                >
                                    <Pause className="w-4 h-4" />
                                    Pause
                                </button>
                            ) : (
                                <button
                                    onClick={resumeRecording}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-primary-300 bg-primary-50 text-primary-700 font-medium text-sm hover:bg-primary-100 transition-colors"
                                >
                                    <Play className="w-4 h-4" />
                                    Resume
                                </button>
                            )}
                            <button
                                onClick={stopRecording}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gray-900 text-white font-medium text-sm hover:bg-gray-800 transition-colors"
                            >
                                <Stop className="w-4 h-4" weight="fill" />
                                Stop Recording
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
            <div className="space-y-6">
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

                {/* Video preview */}
                <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                    <div className="bg-gray-950 relative">
                        <video
                            src={result.url}
                            controls
                            className="w-full max-h-[480px] object-contain"
                        />
                    </div>

                    {/* Info bar */}
                    <div className="p-4 border-t border-gray-100 flex flex-wrap items-center gap-4 text-sm text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                            <FilmStrip className="w-4 h-4 text-gray-400" />
                            {result.format.toUpperCase()}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-gray-400" />
                            {formatDuration(result.duration)}
                        </span>
                        <span className="text-gray-400">
                            {formatSize(result.size)}
                        </span>
                    </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <button
                        onClick={handleDownload}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-primary-600 text-white font-medium text-sm hover:bg-primary-700 transition-colors shadow-sm"
                    >
                        <DownloadSimple className="w-4 h-4" />
                        Download Recording
                    </button>
                    <button
                        onClick={handleReset}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-gray-200 text-gray-700 font-medium text-sm hover:bg-gray-50 transition-colors"
                    >
                        <ArrowCounterClockwise className="w-4 h-4" />
                        New Recording
                    </button>
                </div>
            </div>
        )
    }

    return null
}
