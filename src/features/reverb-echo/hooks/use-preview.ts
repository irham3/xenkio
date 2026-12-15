import { useCallback, useEffect, useRef, useState } from 'react';
import { durationOf, frameCount, type Pcm } from '@/features/audio-editor/lib/pcm';
import { createChain, createSpace, type EffectChain } from '../lib/chain';
import type { EffectSettings } from '../lib/settings';

/** Wait after the last change of decay or size before the reverb space is rebuilt. */
const IMPULSE_DEBOUNCE = 150;

interface Engine {
    context: AudioContext;
    chain: EffectChain;
    buffer: AudioBuffer;
}

/**
 * Plays the sound through the live effect. Sliders change what is heard while it plays; `bypass` switches to the
 * original for comparison without stopping.
 */
export function usePreview(
    pcm: Pcm | null,
    levelGain: number,
    spectrum: Float64Array,
    settings: EffectSettings,
    bypass: boolean,
    loop: boolean,
) {
    const engineRef = useRef<Engine | null>(null);
    const sourceRef = useRef<AudioBufferSourceNode | null>(null);
    /** Context time at which the sound's 0 s would have played. */
    const startedAtRef = useRef(0);
    const settingsRef = useRef(settings);
    const bypassRef = useRef(bypass);
    const [playing, setPlaying] = useState(false);
    const [offset, setOffset] = useState(0);
    const duration = pcm ? durationOf(pcm) : 0;

    const levelGainRef = useRef(levelGain);
    const spectrumRef = useRef(spectrum);
    useEffect(() => {
        levelGainRef.current = levelGain;
        spectrumRef.current = spectrum;
    }, [levelGain, spectrum]);

    useEffect(() => {
        settingsRef.current = settings;
        bypassRef.current = bypass;
        engineRef.current?.chain.apply(settings, bypass);
    }, [settings, bypass]);

    const { decay, size } = settings;
    useEffect(() => {
        const engine = engineRef.current;
        if (!engine) return;
        const timer = setTimeout(
            () => engine.chain.setSpace(createSpace(engine.context, settingsRef.current, spectrumRef.current)),
            IMPULSE_DEBOUNCE,
        );
        return () => clearTimeout(timer);
    }, [decay, size]);

    const stopSource = useCallback(() => {
        const source = sourceRef.current;
        sourceRef.current = null;
        if (!source) return;
        source.onended = null;
        source.stop();
        source.disconnect();
    }, []);

    // A new sound gets a new context; the old one is closed
    useEffect(() => {
        if (!pcm) return;
        return () => {
            stopSource();
            void engineRef.current?.context.close();
            engineRef.current = null;
            setPlaying(false);
            setOffset(0);
        };
    }, [pcm, stopSource]);

    const engineFor = useCallback((sound: Pcm): Engine => {
        if (engineRef.current) return engineRef.current;
        const context = new AudioContext({ sampleRate: sound.sampleRate });
        const buffer = context.createBuffer(sound.channels.length, frameCount(sound), sound.sampleRate);
        sound.channels.forEach((samples, index) => buffer.copyToChannel(samples, index));
        const chain = createChain(
            context,
            settingsRef.current,
            createSpace(context, settingsRef.current, spectrumRef.current),
            levelGainRef.current,
        );
        chain.apply(settingsRef.current, bypassRef.current);
        chain.output.connect(context.destination);
        engineRef.current = { context, chain, buffer };
        return engineRef.current;
    }, []);

    /** Where playback is now, in seconds of the sound. */
    const position = useCallback(() => {
        const engine = engineRef.current;
        if (!engine || !sourceRef.current || duration === 0) return offset;
        // A looping sound wraps around; one that does not loop ends before it would
        return (engine.context.currentTime - startedAtRef.current) % duration;
    }, [duration, offset]);

    const play = useCallback(
        (from: number) => {
            if (!pcm) return;
            const engine = engineFor(pcm);
            stopSource();
            void engine.context.resume();
            const start = Math.max(0, Math.min(from, duration - 0.01));
            const source = new AudioBufferSourceNode(engine.context, { buffer: engine.buffer, loop });
            source.connect(engine.chain.input);
            source.onended = () => {
                if (sourceRef.current !== source) return;
                sourceRef.current = null;
                setPlaying(false);
                setOffset(0);
            };
            source.start(0, start);
            sourceRef.current = source;
            startedAtRef.current = engine.context.currentTime - start;
            setOffset(start);
            setPlaying(true);
        },
        [pcm, duration, loop, engineFor, stopSource],
    );

    const pause = useCallback(() => {
        const at = position();
        stopSource();
        setOffset(at);
        setPlaying(false);
    }, [position, stopSource]);

    /** Moves playback to `time`, playing on from there when it was playing. */
    const seek = useCallback(
        (time: number) => {
            if (sourceRef.current) play(time);
            else setOffset(Math.max(0, Math.min(time, duration)));
        },
        [play, duration],
    );

    // Turning loop on or off takes effect on the sound that is playing
    useEffect(() => {
        if (sourceRef.current) sourceRef.current.loop = loop;
    }, [loop]);

    return { playing, offset, duration, position, play, pause, seek };
}
