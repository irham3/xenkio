import { useState, useEffect } from 'react';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { getFFmpeg } from '../lib/ffmpeg';

/** Starts the shared FFmpeg engine once it has been downloaded; never fetches it by itself. */
export function useFFmpegEngine() {
    const downloaded = useDownloaded('ffmpeg');
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!downloaded || loaded) return;
        getFFmpeg().then(
            () => setLoaded(true),
            (err: unknown) => {
                console.error('Failed to load FFmpeg', err);
                setError('The video engine did not start. Reload the page or try another browser.');
            },
        );
    }, [downloaded, loaded]);

    return { loaded, error };
}
