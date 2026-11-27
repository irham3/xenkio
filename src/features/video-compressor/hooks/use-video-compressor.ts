import { useState, useRef, useEffect, useCallback } from 'react'
import { CompressionSettings, CompressionResult } from '../types'
import { getFFmpeg, ffmpegFetchFile, FFmpegInstance, isFFmpegLoaded } from '@/lib/ffmpeg-engine'

export interface DownloadProgress {
    label: string
    overallPercent: number
}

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
    const [loaded, setLoaded] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const ffmpegRef = useRef<FFmpegInstance | null>(null)
    const cancelRef = useRef<(() => void) | null>(null)
    const [progress, setProgress] = useState(0)
    const [isCompressing, setIsCompressing] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [hasFailed, setHasFailed] = useState(false)
    const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null)

    const load = useCallback(async () => {
        if (loaded || isLoading || hasFailed) return
        setIsLoading(true)
        setError(null)

        let progressInterval: ReturnType<typeof setInterval> | undefined

        if (!isFFmpegLoaded()) {
            setDownloadProgress({ label: 'Connecting...', overallPercent: 5 })
            progressInterval = setInterval(() => {
                setDownloadProgress(prev => {
                    if (!prev || prev.overallPercent >= 90) return prev
                    return {
                        overallPercent: Math.min(90, prev.overallPercent + Math.random() * 5),
                        label: 'Downloading engine...'
                    }
                })
            }, 300)
        }

        try {
            // The bundled ffmpeg core is multi-threaded and needs a cross-origin isolated page.
            if (typeof SharedArrayBuffer === 'undefined') {
                throw new Error('SharedArrayBuffer unavailable')
            }
            const ffmpeg = await getFFmpeg()

            ffmpeg.setProgress(({ ratio }: { ratio: number }) => {
                const clamped = Math.max(0, Math.min(1, ratio))
                setProgress(Math.round(clamped * 100))
            })

            ffmpegRef.current = ffmpeg
            setDownloadProgress({ label: 'Ready', overallPercent: 100 })
            setLoaded(true)
        } catch (err: unknown) {
            console.error('Failed to load FFmpeg', err)
            setError('Failed to load video engine. Please refresh or try a different browser.')
            setHasFailed(true)
            setDownloadProgress(null)
        } finally {
            clearInterval(progressInterval)
            setIsLoading(false)
        }
    }, [loaded, isLoading, hasFailed])

    useEffect(() => {
        load()
    }, [load])

    /** Run one ffmpeg command; rejects with CancelledError if cancel() is called meanwhile. */
    const runCommand = (ffmpeg: FFmpegInstance, args: string[]): Promise<void> =>
        new Promise<void>((resolve, reject) => {
            cancelRef.current = () => reject(new CancelledError())
            ffmpeg.run(...args).then(resolve, reject)
        }).finally(() => {
            cancelRef.current = null
        })

    const cancel = useCallback(() => {
        const abort = cancelRef.current
        const ffmpeg = ffmpegRef.current
        if (!abort || !ffmpeg) return
        abort()
        try {
            ffmpeg.exit()
        } catch {
            // ffmpeg 0.10 throws ExitStatus while terminating its worker threads
        }
        // shortcut: the shared 0.10 engine cannot be reloaded after exit(), so a page reload is needed; upgrade with a resettable engine in src/lib
        ffmpegRef.current = null
        setLoaded(false)
        setHasFailed(true)
        setError('Compression cancelled. Reload the page to compress another video.')
    }, [])

    // Stop a running encode when the user leaves the page
    useEffect(() => cancel, [cancel])

    /**
     * Run a single FFmpeg encode pass and return the output blob.
     * Returns null if encoding fails or produces empty output.
     */
    const runEncode = async (
        ffmpeg: FFmpegInstance,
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
            const ffmpegFile = await ffmpegFetchFile(file)
            ffmpeg.FS('writeFile', inputFileName, ffmpegFile)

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
                const out = ffmpeg.FS('readFile', outputFileName)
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
            try { ffmpeg.FS('unlink', inputFileName) } catch { /* engine exited or file missing */ }
            try { ffmpeg.FS('unlink', outputFileName) } catch { /* engine exited or file missing */ }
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

            let blob = await runEncode(
                ffmpeg, file, targetKbps, settings.resolution,
                settings.audioMode, settings.audioBitrate,
            )

            // Audio stream may not fit in MP4 when copied; retry with AAC
            if (!blob && settings.audioMode === 'copy') {
                setProgress(0)
                blob = await runEncode(ffmpeg, file, targetKbps, settings.resolution, 'compress', 96)
            }

            if (!blob) {
                throw new Error('Compression failed. The video format may not be supported, try a different file.')
            }

            // Still larger than the source: retry with lower resolution, lower bitrate and no audio
            if (blob.size >= file.size) {
                setProgress(0)
                const lowerRes = settings.resolution === 'original' ? '480' : settings.resolution
                blob = await runEncode(ffmpeg, file, Math.round(targetKbps * 0.4), lowerRes, 'remove', 0)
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
