import { useCallback, useEffect, useRef, useState } from 'react';
import { durationOf, frameCount, type Pcm } from '../lib/pcm';

const buffers = new WeakMap<Pcm, AudioBuffer>();

function audioBufferOf(pcm: Pcm): AudioBuffer {
    const cached = buffers.get(pcm);
    if (cached) return cached;
    const buffer = new AudioBuffer({
        length: Math.max(1, frameCount(pcm)),
        numberOfChannels: pcm.channels.length,
        sampleRate: pcm.sampleRate,
    });
    pcm.channels.forEach((channel, i) => buffer.copyToChannel(channel, i));
    buffers.set(pcm, buffer);
    return buffer;
}

interface Running {
    source: AudioBufferSourceNode;
    /** Context time at which `from` was playing. */
    startedAt: number;
    from: number;
    to: number;
}

/**
 * Plays `pcm` through Web Audio. The position lives in a ref (read it with `position()`) so the page does not
 * re-render every frame; `onStop` is told where playback stopped.
 */
export function usePlayback(pcm: Pcm | null, onStop: (position: number) => void) {
    const contextRef = useRef<AudioContext | null>(null);
    const runningRef = useRef<Running | null>(null);
    const [playing, setPlaying] = useState(false);
    const onStopRef = useRef(onStop);
    useEffect(() => {
        onStopRef.current = onStop;
    });

    const position = useCallback((): number | null => {
        const running = runningRef.current;
        const context = contextRef.current;
        if (!running || !context) return null;
        return Math.min(running.to, running.from + (context.currentTime - running.startedAt));
    }, []);

    /** Ends playback; `notify` reports where it stopped. */
    const halt = useCallback(
        (notify: boolean) => {
            const running = runningRef.current;
            if (!running) return;
            const at = position() ?? running.from;
            runningRef.current = null;
            running.source.onended = null;
            running.source.stop();
            setPlaying(false);
            if (notify) onStopRef.current(at);
        },
        [position],
    );
    const stop = useCallback(() => halt(true), [halt]);

    const play = useCallback(
        (from: number, to?: number) => {
            if (!pcm) return;
            stop();
            const context = contextRef.current ?? new AudioContext();
            contextRef.current = context;
            void context.resume();
            const end = Math.min(to ?? durationOf(pcm), durationOf(pcm));
            const start = from >= end ? 0 : from;
            const source = new AudioBufferSourceNode(context, { buffer: audioBufferOf(pcm) });
            source.connect(context.destination);
            const running: Running = { source, startedAt: context.currentTime, from: start, to: end };
            source.onended = () => {
                if (runningRef.current !== running) return;
                runningRef.current = null;
                setPlaying(false);
                onStopRef.current(end);
            };
            source.start(0, start, end - start);
            runningRef.current = running;
            setPlaying(true);
        },
        [pcm, stop],
    );

    // A new buffer (an edit, undo or redo) ends what was playing; the edit has already placed the playhead
    useEffect(() => () => halt(false), [pcm, halt]);
    useEffect(
        () => () => {
            void contextRef.current?.close();
            contextRef.current = null;
        },
        [],
    );

    return { playing, play, stop, position };
}
