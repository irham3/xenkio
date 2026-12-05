import { useState, useCallback, useEffect, useRef } from 'react';
import { morseTones } from '../lib/morse-utils';

const DOT_SECONDS = 0.06; // 20 words per minute
const PITCH_HZ = 600;
const VOLUME = 0.2;
const RAMP_SECONDS = 0.004; // soft edges avoid clicks

export function useMorsePlayer() {
    const contextRef = useRef<AudioContext | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);

    const stop = useCallback(() => {
        const context = contextRef.current;
        contextRef.current = null;
        if (context) void context.close();
        setIsPlaying(false);
    }, []);

    useEffect(() => stop, [stop]);

    const play = useCallback(
        (morse: string) => {
            stop();
            const tones = morseTones(morse);
            const last = tones.at(-1);
            if (!last) return;

            const context = new AudioContext();
            const oscillator = context.createOscillator();
            const gain = context.createGain();
            oscillator.frequency.value = PITCH_HZ;
            gain.gain.value = 0;
            oscillator.connect(gain).connect(context.destination);

            const begin = context.currentTime + 0.05;
            for (const tone of tones) {
                const on = begin + tone.start * DOT_SECONDS;
                gain.gain.setTargetAtTime(VOLUME, on, RAMP_SECONDS);
                gain.gain.setTargetAtTime(0, on + tone.length * DOT_SECONDS, RAMP_SECONDS);
            }
            oscillator.onended = () => {
                if (contextRef.current === context) stop();
            };
            oscillator.start();
            oscillator.stop(begin + (last.start + last.length + 1) * DOT_SECONDS);

            contextRef.current = context;
            setIsPlaying(true);
        },
        [stop],
    );

    return { isPlaying, play, stop };
}
