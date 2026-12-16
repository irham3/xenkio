'use client';

import { useState, useCallback } from 'react';

export function usePreviewPlayback() {
    const [isPlaying, setIsPlaying] = useState(true);
    const [animKey, setAnimKey] = useState(0);

    const handleRestart = useCallback(() => {
        setAnimKey((key) => key + 1);
    }, []);

    const togglePlay = useCallback(() => {
        setIsPlaying((prev) => !prev);
    }, []);

    /** Restarts the animation from the beginning and makes sure it is running. */
    const replay = useCallback(() => {
        setAnimKey((key) => key + 1);
        setIsPlaying(true);
    }, []);

    return { isPlaying, animKey, handleRestart, togglePlay, replay };
}
