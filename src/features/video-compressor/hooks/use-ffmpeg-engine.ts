import { useState, useRef, useEffect, useCallback } from 'react';
import { getFFmpeg, isFFmpegLoaded, terminateFFmpeg, FFmpeg } from '../lib/ffmpeg';

export interface DownloadProgress {
    label: string;
    overallPercent: number;
}

const CONNECTING: DownloadProgress = { label: 'Connecting...', overallPercent: 5 };

/** Loads the shared FFmpeg engine on mount, and again after `restart()`. */
export function useFFmpegEngine() {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState<DownloadProgress | null>(null);
    const ffmpegRef = useRef<FFmpeg | null>(null);
    const isLoading = !loaded && !error;

    useEffect(() => {
        if (!isLoading) return;

        let progressInterval: ReturnType<typeof setInterval> | undefined;

        if (!isFFmpegLoaded()) {
            progressInterval = setInterval(() => {
                setProgress((prev) => {
                    const current = prev ?? CONNECTING;
                    if (current.overallPercent >= 90) return current;
                    return {
                        overallPercent: Math.min(90, current.overallPercent + Math.random() * 5),
                        label: 'Downloading engine...',
                    };
                });
            }, 300);
        }

        getFFmpeg()
            .then((ffmpeg) => {
                ffmpegRef.current = ffmpeg;
                setProgress({ label: 'Ready', overallPercent: 100 });
                setLoaded(true);
            })
            .catch((err: unknown) => {
                console.error('Failed to load FFmpeg', err);
                setError('Failed to load video engine. Please refresh or try a different browser.');
                setProgress(null);
            })
            .finally(() => clearInterval(progressInterval));

        return () => clearInterval(progressInterval);
    }, [isLoading]);

    /** Kills the engine; dropping `loaded` starts a fresh one. */
    const restart = useCallback(() => {
        terminateFFmpeg();
        ffmpegRef.current = null;
        setProgress(null);
        setLoaded(false);
    }, []);

    return {
        loaded,
        isLoading,
        error,
        downloadProgress: isLoading ? (progress ?? CONNECTING) : progress,
        ffmpegRef,
        restart,
    };
}
