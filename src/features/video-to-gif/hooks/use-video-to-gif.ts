import { useState, useRef, useEffect, useCallback } from 'react'
import { getFFmpeg, fetchFile, FFmpeg, isFFmpegLoaded, terminateFFmpeg, runFFmpeg, deleteFiles } from '@/features/video-compressor/lib/ffmpeg'

export interface GifSettings {
    fps: number
    width: number
    startTime: number
    duration: number
}

export interface GifResult {
    url: string
    blob: Blob
    size: number
    fileName: string
    timeTaken: number
    width: number
}

export interface DownloadProgress {
    label: string
    overallPercent: number
}

export const DEFAULT_GIF_SETTINGS: GifSettings = {
    fps: 15,
    width: 480,
    startTime: 0,
    duration: 5,
}

class CancelledError extends Error {
    constructor() {
        super('Conversion cancelled')
    }
}

export function isCancelledError(err: unknown): boolean {
    return err instanceof CancelledError
}

/** Maps ffmpeg's per-command ratio onto the overall progress bar. */
interface ProgressPhase {
    offset: number
    span: number
    /** ffmpeg reports time / full input duration; this rescales it to the trimmed clip. */
    scale: number
}

export function useVideoToGif() {
    const [loaded, setLoaded] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const ffmpegRef = useRef<FFmpeg | null>(null)
    const cancelRef = useRef<(() => void) | null>(null)
    const phaseRef = useRef<ProgressPhase>({ offset: 0, span: 100, scale: 1 })
    const [progress, setProgress] = useState(0)
    const [isConverting, setIsConverting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null)

    const load = useCallback(async () => {
        if (loaded || isLoading || error) return
        setIsLoading(true)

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
            const ffmpeg = await getFFmpeg()
            ffmpegRef.current = ffmpeg
            setDownloadProgress({ label: 'Ready', overallPercent: 100 })
            setLoaded(true)
        } catch (err: unknown) {
            console.error('Failed to load FFmpeg', err)
            setError('Failed to load video engine. Please refresh or try a different browser.')
            setDownloadProgress(null)
        } finally {
            clearInterval(progressInterval)
            setIsLoading(false)
        }
    }, [loaded, isLoading, error])

    useEffect(() => {
        load()
    }, [load])

    const runCommand = (ffmpeg: FFmpeg, args: string[]): Promise<void> =>
        new Promise<void>((resolve, reject) => {
            cancelRef.current = () => reject(new CancelledError())
            runFFmpeg(ffmpeg, args, ratio => {
                const { offset, span, scale } = phaseRef.current
                const clamped = Math.max(0, Math.min(1, ratio * scale))
                setProgress(Math.round(offset + clamped * span))
            }).then(resolve, reject)
        }).finally(() => {
            cancelRef.current = null
        })

    const cancel = useCallback(() => {
        const abort = cancelRef.current
        const ffmpeg = ffmpegRef.current
        if (!abort || !ffmpeg) return
        abort()
        terminateFFmpeg()
        // Dropping `loaded` makes the load effect start a fresh engine for the next clip
        ffmpegRef.current = null
        setLoaded(false)
    }, [])

    // Stop a running conversion when the user leaves the page
    useEffect(() => cancel, [cancel])

    /**
     * Two-pass palette GIF encode. `sourceDuration` is the full video length, used to
     * report progress for the trimmed range. Throws on failure or CancelledError.
     */
    const convertToGif = async (
        file: File,
        settings: GifSettings,
        sourceDuration: number,
    ): Promise<GifResult> => {
        const ffmpeg = ffmpegRef.current
        if (!loaded || !ffmpeg) throw new Error('Video engine is not ready yet.')

        setIsConverting(true)
        setProgress(0)
        const startTime = Date.now()

        // Only a plain extension from the user's file name reaches the ffmpeg FS path
        const ext = file.name.match(/\.[a-z0-9]{1,5}$/i)?.[0] ?? '.mp4'
        const ts = Date.now()
        const inputFileName = `input_${ts}${ext}`
        const paletteFileName = `palette_${ts}.png`
        const outputFileName = `output_${ts}.gif`

        try {
            await ffmpeg.writeFile(inputFileName, await fetchFile(file))

            // Never upscale beyond the source width
            const filters = `fps=${settings.fps},scale=min(${settings.width}\\,iw):-1:flags=lanczos`
            const timeArgs = ['-ss', settings.startTime.toFixed(2), '-t', settings.duration.toFixed(2)]

            // Pass 1: build an optimal 256-color palette from the clip
            phaseRef.current = { offset: 0, span: 10, scale: 1 }
            await runCommand(ffmpeg, [
                ...timeArgs,
                '-i', inputFileName,
                '-vf', `${filters},palettegen=stats_mode=diff`,
                '-y', paletteFileName,
            ])

            // Pass 2: palette is input 0 so ffmpeg's progress uses the video's duration
            phaseRef.current = {
                offset: 10,
                span: 90,
                scale: settings.duration > 0 ? sourceDuration / settings.duration : 1,
            }
            await runCommand(ffmpeg, [
                '-i', paletteFileName,
                ...timeArgs,
                '-i', inputFileName,
                '-lavfi', `[1:v]${filters}[x];[x][0:v]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
                '-loop', '0',
                '-y', outputFileName,
            ])

            const data = await ffmpeg.readFile(outputFileName)
            if (!(data instanceof Uint8Array) || data.length === 0) {
                throw new Error('Conversion produced an empty file.')
            }
            const blob = new Blob([new Uint8Array(data)], { type: 'image/gif' })

            return {
                url: URL.createObjectURL(blob),
                blob,
                size: blob.size,
                fileName: `${file.name.replace(/\.[^/.]+$/, '')}.gif`,
                timeTaken: Date.now() - startTime,
                width: settings.width,
            }
        } catch (err: unknown) {
            if (isCancelledError(err)) throw err
            console.error('GIF conversion failed', err)
            throw new Error('Conversion failed. Try a shorter clip or lower resolution.')
        } finally {
            await deleteFiles(ffmpeg, [inputFileName, paletteFileName, outputFileName])
            setIsConverting(false)
        }
    }

    return {
        loaded,
        isLoading,
        isConverting,
        progress,
        error,
        convertToGif,
        cancel,
        downloadProgress,
    }
}
