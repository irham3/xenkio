'use client'

import { useState, useEffect } from 'react'
import {
    Microphone,
    Record,
    Pause,
    Stop,
    Play,
    DownloadSimple,
    ArrowCounterClockwise,
    WarningCircle,
    Clock,
    MusicNote,
    CaretDown,
    CaretUp,
    SlidersHorizontal,
} from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useSoundRecorder } from '../hooks/use-sound-recorder'
import { formatDuration, formatSize } from '../lib/format'
import { DEFAULT_SETTINGS } from '../types'
import type { RecorderSettings } from '../types'

// ─── Format options ───────────────────────────────────────────────────────────

const FORMAT_OPTIONS = [
    { value: 'webm' as const, label: 'WebM', desc: 'Opus codec' },
    { value: 'mp4' as const, label: 'MP4', desc: 'AAC codec' },
]

// ─── Status badge ─────────────────────────────────────────────────────────────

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

// ─── Level Meter ──────────────────────────────────────────────────────────────

/** Input level from 0 to 100, 0 when there is no stream to listen to. */
function useAudioLevel(stream: MediaStream | null): number {
    const [level, setLevel] = useState(0)

    useEffect(() => {
        if (!stream) return
        // The meter is optional, so a browser without Web Audio just shows silence.
        if (typeof AudioContext === 'undefined') return
        const context = new AudioContext()
        const analyser = context.createAnalyser()
        analyser.fftSize = 256
        context.createMediaStreamSource(stream).connect(analyser)
        void context.resume()

        const data = new Uint8Array(analyser.frequencyBinCount)
        let frame = requestAnimationFrame(function tick() {
            analyser.getByteFrequencyData(data)
            const average = data.reduce((sum, value) => sum + value, 0) / data.length
            setLevel(Math.min(100, (average / 128) * 100))
            frame = requestAnimationFrame(tick)
        })

        return () => {
            cancelAnimationFrame(frame)
            void context.close()
        }
    }, [stream])

    return stream ? level : 0
}

function LevelMeter({ stream }: { stream: MediaStream | null }) {
    const level = useAudioLevel(stream)
    const bars = 20
    const filled = Math.round((level / 100) * bars)
    return (
        <div className="flex items-end gap-0.5 h-8" aria-hidden>
            {Array.from({ length: bars }).map((_, i) => (
                <div
                    key={i}
                    className={cn(
                        'w-1.5 rounded-sm transition-all duration-75',
                        i < filled
                            ? i < bars * 0.6
                                ? 'bg-green-500'
                                : i < bars * 0.85
                                  ? 'bg-amber-400'
                                  : 'bg-red-500'
                            : 'bg-gray-200',
                        i < filled
                            ? i < filled * 0.4
                                ? 'h-3'
                                : i < filled * 0.7
                                  ? 'h-5'
                                  : 'h-8'
                            : 'h-3'
                    )}
                />
            ))}
        </div>
    )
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
    } = useSoundRecorder()

    const [settings, setSettings] = useState<RecorderSettings>(DEFAULT_SETTINGS)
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

    // ─── Idle / Settings view ─────────────────────────────────────────────────
    if (status === 'idle' || status === 'starting') {
        return (
            <div className="space-y-6">
                <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                    <div className="p-8 md:p-12 flex flex-col items-center text-center">
                        <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-5">
                            <Microphone className="w-8 h-8 text-primary-600" aria-hidden />
                        </div>
                        <h2 className="text-lg font-semibold text-gray-900 mb-1">
                            Record Your Voice
                        </h2>
                        <p className="text-sm text-gray-500 mb-8 max-w-md">
                            Capture audio from your microphone and download it as a file. Everything stays in your browser — nothing is uploaded.
                        </p>

                        <button
                            type="button"
                            onClick={() => startRecording(settings)}
                            disabled={status === 'starting'}
                            className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-red-600 text-white font-medium text-sm hover:bg-red-700 transition-colors shadow-sm disabled:opacity-60"
                        >
                            <Record className="w-4 h-4" weight="fill" />
                            {status === 'starting' ? 'Waiting for permission' : 'Start Recording'}
                        </button>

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

                    {showAdvanced && (
                        <div className="border-t border-gray-100 bg-gray-50/50 px-8 py-5">
                            <div className="max-w-xs mx-auto space-y-4">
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
                                                    'flex-1 px-3 py-2 rounded-lg border text-sm transition-colors text-center',
                                                    settings.format === opt.value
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

                {error && (
                    <div role="alert" className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-100">
                        <WarningCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                        <p className="text-sm text-red-700">{error}</p>
                    </div>
                )}
            </div>
        )
    }

    // ─── Recording / Paused view ──────────────────────────────────────────────
    if (status === 'recording' || status === 'paused') {
        return (
            <div className="space-y-6">
                <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                    <div className="p-8 md:p-12 flex flex-col items-center text-center">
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

                        <div className="mb-2">
                            <StatusBadge status={status} />
                        </div>
                        <p className="text-4xl font-mono font-bold text-gray-900 tracking-wider mb-6">
                            {formatDuration(duration)}
                        </p>

                        {/* Level meter */}
                        <div className="mb-8">
                            <LevelMeter stream={status === 'recording' ? stream : null} />
                        </div>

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

    // ─── Result view ──────────────────────────────────────────────────────────
    if (status === 'stopped' && result) {
        return (
            <div className="space-y-6">
                <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                    <div className="p-6">
                        {error && <p role="alert" className="text-sm text-red-700 mb-3">{error}</p>}
                        <audio
                            src={result.url}
                            controls
                            className="w-full"
                        />
                    </div>

                    <div className="px-6 pb-4 flex flex-wrap items-center gap-4 text-sm text-gray-600 border-t border-gray-100 pt-4">
                        <span className="inline-flex items-center gap-1.5">
                            <MusicNote className="w-4 h-4 text-gray-400" />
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
