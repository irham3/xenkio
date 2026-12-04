import { useState, useRef, useEffect, useCallback } from 'react'
import { useLeaveGuard } from '@/lib/leave-guard'
import { CompressionSettings, CompressionResult } from '../types'
import { fetchFile, FFmpeg, runFFmpeg, deleteFiles } from '../lib/ffmpeg'
import { useFFmpegEngine } from './use-ffmpeg-engine'

class CancelledError extends Error {
    constructor() {
        super('Compression cancelled')
    }
}

export function isCancelledError(err: unknown): boolean {
    return err instanceof CancelledError
}

/**
 * Get video duration using the HTML5 Video element.
 */
function getVideoDuration(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video')
        video.preload = 'metadata'
        const url = URL.createObjectURL(file)

        const cleanup = () => {
            window.clearTimeout(timeoutId)
            video.removeAttribute('src')
            video.load()
            URL.revokeObjectURL(url)
        }

        const timeoutId = window.setTimeout(() => {
            cleanup()
            reject(new Error('Timeout loading video metadata'))
        }, 10000)

        video.onloadedmetadata = () => {
            const duration = video.duration
            cleanup()
            if (!duration || !isFinite(duration) || duration <= 0) {
                reject(new Error('Could not determine video duration'))
            } else {
                resolve(duration)
            }
        }

        video.onerror = () => {
            cleanup()
            reject(new Error('Could not load video metadata'))
        }

        video.src = url
    })
}

/** Scale filter that never upscales and always yields even dimensions (required by libx264 + yuv420p). */
function scaleFilter(resolution: string): string {
    if (resolution === 'original') return 'scale=trunc(iw/2)*2:trunc(ih/2)*2'
    return `scale=-2:trunc(min(${resolution}\\,ih)/2)*2`
}

export function useVideoCompressor() {
    const { loaded, isLoading, error, downloadProgress, ffmpegRef, restart } = useFFmpegEngine()
    const cancelRef = useRef<(() => void) | null>(null)
    const [progress, setProgress] = useState(0)
    const [isCompressing, setIsCompressing] = useState(false)

    /** Run one ffmpeg command; rejects with CancelledError if cancel() is called meanwhile. */
    const runCommand = (ffmpeg: FFmpeg, args: string[]): Promise<void> =>
        new Promise<void>((resolve, reject) => {
            cancelRef.current = () => reject(new CancelledError())
            runFFmpeg(ffmpeg, args, ratio => {
                setProgress(Math.round(Math.max(0, Math.min(1, ratio)) * 100))
            }).then(resolve, reject)
        }).finally(() => {
            cancelRef.current = null
        })

    const cancel = useCallback(() => {
        const abort = cancelRef.current
        const ffmpeg = ffmpegRef.current
        if (!abort || !ffmpeg) return
        abort()
        restart()
    }, [ffmpegRef, restart])

    // Stop a running encode when the user leaves the page
    useEffect(() => cancel, [cancel])
    useLeaveGuard(isCompressing, cancel)

    /**
     * Run a single FFmpeg encode pass and return the output blob.
     * Returns null if encoding fails or produces empty output.
     */
    const runEncode = async (
        ffmpeg: FFmpeg,
        file: File,
        targetKbps: number,
        resolution: string,
        audioMode: 'copy' | 'compress' | 'remove',
        audioBitrate: number,
    ): Promise<Blob | null> => {
        // Only a plain extension from the user's file name reaches the ffmpeg FS path
        const ext = file.name.match(/\.[a-z0-9]{1,5}$/i)?.[0] ?? '.mp4'
        const ts = Date.now()
        const inputFileName = `in_${ts}${ext}`
        const outputFileName = `out_${ts}.mp4`

        try {
            await ffmpeg.writeFile(inputFileName, await fetchFile(file))

            const args = ['-i', inputFileName, '-c:v', 'libx264', '-preset', 'fast']

            if (targetKbps > 0) {
                args.push('-b:v', `${targetKbps}k`)
                args.push('-maxrate', `${Math.round(targetKbps * 1.5)}k`)
                args.push('-bufsize', `${Math.round(targetKbps * 2)}k`)
            } else {
                args.push('-crf', '40')
            }

            args.push('-vf', scaleFilter(resolution), '-pix_fmt', 'yuv420p')

            if (audioMode === 'remove') {
                args.push('-an')
            } else if (audioMode === 'copy') {
                args.push('-c:a', 'copy')
            } else {
                args.push('-c:a', 'aac', '-b:a', `${audioBitrate}k`)
            }

            args.push('-movflags', '+faststart', '-threads', '1', '-y', outputFileName)

            await runCommand(ffmpeg, args)

            let data: Uint8Array
            try {
                const out = await ffmpeg.readFile(outputFileName)
                if (!(out instanceof Uint8Array)) return null
                data = out
            } catch {
                return null
            }

            if (data.length < 1000) return null

            return new Blob([new Uint8Array(data)], { type: 'video/mp4' })
        } catch (err) {
            if (isCancelledError(err)) throw err
            console.error('[VideoCompressor] Encode failed:', err)
            return null
        } finally {
            await deleteFiles(ffmpeg, [inputFileName, outputFileName])
        }
    }

    /** Throws on failure (message is user-facing) or with a cancelled error (see isCancelledError). */
    const compressVideo = async (
        file: File,
        settings: CompressionSettings
    ): Promise<CompressionResult> => {
        const ffmpeg = ffmpegRef.current
        if (!loaded || !ffmpeg) throw new Error('Video engine is not ready yet.')

        setIsCompressing(true)
        setProgress(0)
        const startTime = Date.now()

        try {
            let duration: number
            try {
                duration = await getVideoDuration(file)
            } catch {
                // Unknown duration: assume 60s so the bitrate target stays conservative
                duration = 60
            }

            const originalKbps = (file.size * 8) / duration / 1000
            const targetAudioKbps = settings.audioMode === 'compress' ? settings.audioBitrate : 0
            const targetKbps = Math.max(50, Math.round((originalKbps * settings.ratio) - targetAudioKbps))

            let { audioMode, audioBitrate } = settings
            let blob = await runEncode(ffmpeg, file, targetKbps, settings.resolution, audioMode, audioBitrate)

            // Audio stream may not fit in MP4 when copied; retry with AAC
            if (!blob && audioMode === 'copy') {
                audioMode = 'compress'
                audioBitrate = 96
                setProgress(0)
                blob = await runEncode(ffmpeg, file, targetKbps, settings.resolution, audioMode, audioBitrate)
            }

            if (!blob) {
                throw new Error('Compression failed. The video format may not be supported, try a different file.')
            }

            // Still not smaller: retry at a lower bitrate, keeping the chosen resolution and audio
            if (blob.size >= file.size) {
                setProgress(0)
                blob = await runEncode(ffmpeg, file, Math.round(targetKbps * 0.4), settings.resolution, audioMode, audioBitrate)
                if (!blob) throw new Error('Compression failed on retry.')
            }

            return {
                url: URL.createObjectURL(blob),
                blob,
                size: blob.size,
                fileName: `compressed_${file.name.replace(/\.[^/.]+$/, '')}.mp4`,
                timeTaken: Date.now() - startTime,
            }
        } finally {
            setIsCompressing(false)
        }
    }

    return {
        loaded,
        isLoading,
        isCompressing,
        progress,
        error,
        compressVideo,
        cancel,
        downloadProgress,
    }
}
