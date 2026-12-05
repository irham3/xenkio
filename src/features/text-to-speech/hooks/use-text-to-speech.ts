import { useState, useEffect, useCallback, useRef } from 'react';
import { TextToSpeechState, TextToSpeechOptions } from '../types';
import { DEFAULT_LANGUAGE, DEFAULT_RATE, DEFAULT_PITCH, DEFAULT_VOLUME } from '../constants';

// Chrome silently stops utterances that run longer than ~15s, so long text is spoken in chunks.
const MAX_CHUNK_LENGTH = 160;

/** Splits text into sentence-sized chunks no longer than MAX_CHUNK_LENGTH. */
export function splitIntoChunks(text: string): string[] {
    const sentences = text.match(/[^.!?。！？\n]+[.!?。！？]*\s*|\n+/g) ?? [text];
    const chunks: string[] = [];
    let current = '';

    const pushWords = (sentence: string) => {
        for (const word of sentence.split(/(\s+)/)) {
            if ((current + word).length > MAX_CHUNK_LENGTH && current.trim()) {
                chunks.push(current.trim());
                current = '';
            }
            current += word;
        }
    };

    for (const sentence of sentences) {
        if ((current + sentence).length <= MAX_CHUNK_LENGTH) {
            current += sentence;
            continue;
        }
        if (current.trim()) chunks.push(current.trim());
        current = '';
        if (sentence.length <= MAX_CHUNK_LENGTH) {
            current = sentence;
        } else {
            pushWords(sentence);
        }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
}

export function useTextToSpeech(options: TextToSpeechOptions = {}) {
    // Assume support until checked on the client, so the first render matches the server
    const [state, setState] = useState<TextToSpeechState>({
        isSpeaking: false,
        isPaused: false,
        isSupported: true,
        error: null,
        voices: [],
    });

    // Keeps queued utterances referenced; Chrome may garbage-collect them and drop their events.
    const queueRef = useRef<SpeechSynthesisUtterance[]>([]);

    useEffect(() => {
        if (!('speechSynthesis' in window)) {
            const rafId = requestAnimationFrame(() => {
                setState((prev) => ({ ...prev, isSupported: false }));
            });
            return () => cancelAnimationFrame(rafId);
        }

        const synth = window.speechSynthesis;
        const loadVoices = () => {
            const availableVoices = synth.getVoices();
            if (availableVoices.length > 0) {
                setState((prev) => ({ ...prev, voices: availableVoices }));
            }
        };

        // Voices load asynchronously in Chrome; voiceschanged fires once they are ready
        const rafId = requestAnimationFrame(loadVoices);
        synth.addEventListener('voiceschanged', loadVoices);

        return () => {
            cancelAnimationFrame(rafId);
            synth.removeEventListener('voiceschanged', loadVoices);
            queueRef.current = [];
            synth.cancel();
        };
    }, []);

    const speak = useCallback(
        (text: string) => {
            if (!text.trim()) {
                setState((prev) => ({ ...prev, error: 'Please enter some text to speak.' }));
                return;
            }

            const synth = window.speechSynthesis;
            queueRef.current = [];
            synth.cancel();

            const chunks = splitIntoChunks(text);
            const utterances = chunks.map((chunk, index) => {
                const utterance = new SpeechSynthesisUtterance(chunk);
                utterance.lang = options.voice?.lang ?? options.lang ?? DEFAULT_LANGUAGE;
                utterance.rate = options.rate ?? DEFAULT_RATE;
                utterance.pitch = options.pitch ?? DEFAULT_PITCH;
                utterance.volume = options.volume ?? DEFAULT_VOLUME;
                if (options.voice) utterance.voice = options.voice;

                utterance.onstart = () => {
                    if (index === 0) {
                        setState((prev) => ({ ...prev, isSpeaking: true, isPaused: false, error: null }));
                    }
                };

                if (index === chunks.length - 1) {
                    utterance.onend = () => {
                        if (queueRef.current !== utterances) return;
                        queueRef.current = [];
                        setState((prev) => ({ ...prev, isSpeaking: false, isPaused: false }));
                    };
                }

                utterance.onerror = (event) => {
                    // cancel() reports queued utterances as canceled/interrupted; that is not an error
                    if (event.error === 'canceled' || event.error === 'interrupted') return;
                    if (queueRef.current !== utterances) return;
                    queueRef.current = [];
                    synth.cancel();
                    setState((prev) => ({
                        ...prev,
                        isSpeaking: false,
                        isPaused: false,
                        error: `Speech synthesis error: ${event.error}`,
                    }));
                };

                return utterance;
            });

            queueRef.current = utterances;
            // Some engines skip onstart; mark speaking right away so the controls respond
            setState((prev) => ({ ...prev, isSpeaking: true, isPaused: false, error: null }));
            for (const utterance of utterances) synth.speak(utterance);
        },
        [options.lang, options.rate, options.pitch, options.volume, options.voice],
    );

    const pause = useCallback(() => {
        window.speechSynthesis.pause();
        setState((prev) => (prev.isSpeaking ? { ...prev, isPaused: true } : prev));
    }, []);

    const resume = useCallback(() => {
        window.speechSynthesis.resume();
        setState((prev) => ({ ...prev, isPaused: false }));
    }, []);

    const stop = useCallback(() => {
        queueRef.current = [];
        window.speechSynthesis.cancel();
        setState((prev) => ({ ...prev, isSpeaking: false, isPaused: false }));
    }, []);

    return {
        ...state,
        speak,
        pause,
        resume,
        stop,
    };
}
