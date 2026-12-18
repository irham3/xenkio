'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { decodeFile, normalize } from '@/features/meeting-notes/lib/audio';
import { createEngine, type Engine } from '@/features/meeting-notes/lib/engine';
import { speechModels, type GpuSupport } from '@/features/meeting-notes/lib/models';
import { translate } from '@/features/translator/lib/client';
import { fillPlan, planText } from '@/features/translator/lib/text';
import type { Language } from '@/features/translator/models';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloads } from '@/lib/downloads/use-downloads';
import {
    MAX_TURN_SECONDS,
    translationDownloads,
    translationModel,
    voiceFor,
    type Side,
    type Turn,
} from '../lib/interpreter';

export type Phase = 'idle' | 'recording' | 'loading' | 'listening' | 'translating';

/** The speech model used until the person picks one: good with Indonesian, light enough for most laptops. */
const DEFAULT_SPEECH = 'small';

function useVoices() {
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    useEffect(() => {
        if (typeof speechSynthesis === 'undefined') return;
        const read = () => setVoices(speechSynthesis.getVoices());
        read();
        speechSynthesis.addEventListener('voiceschanged', read);
        return () => speechSynthesis.removeEventListener('voiceschanged', read);
    }, []);
    return voices;
}

export function useInterpreter() {
    const [languages, setLanguages] = useState<Record<Side, Language>>({ a: 'id', b: 'en' });
    const [chosenSpeech, setChosenSpeech] = useState<string | null>(null);
    const [gpu, setGpu] = useState<GpuSupport | null>(null);
    const [phase, setPhase] = useState<Phase>('idle');
    const [speaker, setSpeaker] = useState<Side | null>(null);
    const [seconds, setSeconds] = useState(0);
    const [loadPercent, setLoadPercent] = useState(0);
    const [turns, setTurns] = useState<Turn[]>([]);
    const [readAloud, setReadAloud] = useState(true);
    const [error, setError] = useState('');
    const voices = useVoices();

    const engineRef = useRef<{ id: string; engine: Engine } | null>(null);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const nextId = useRef(0);

    const speechOptions = useMemo(() => (gpu ? speechModels(gpu) : []), [gpu]);
    const { items } = useDownloads(speechOptions.map((option) => option.downloadId));
    const saved = (id: string) => items[id]?.status === 'saved';
    const speechId =
        chosenSpeech ??
        speechOptions.find((option) => option.supported && saved(option.downloadId))?.id ??
        DEFAULT_SPEECH;
    const speech = speechOptions.find((option) => option.id === speechId) ?? null;
    const translationIds = translationDownloads(languages.a, languages.b);
    const { items: translationItems } = useDownloads(translationIds);
    const ready =
        speech !== null &&
        saved(speech.downloadId) &&
        translationIds.every((id) => translationItems[id]?.status === 'saved');

    useEffect(() => {
        let current = true;
        void detectDevice().then((device) => {
            if (current) setGpu({ webgpu: device.gpu, f16: device.f16 });
        });
        return () => {
            current = false;
        };
    }, []);

    useEffect(
        () => () => {
            recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
            abortRef.current?.abort();
            engineRef.current?.engine.dispose();
            if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
        },
        [],
    );

    // A turn that runs long stops by itself.
    useEffect(() => {
        if (phase !== 'recording') return;
        const started = Date.now();
        const timer = setInterval(() => {
            const elapsed = Math.floor((Date.now() - started) / 1000);
            setSeconds(elapsed);
            if (elapsed >= MAX_TURN_SECONDS) recorderRef.current?.stop();
        }, 250);
        return () => clearInterval(timer);
    }, [phase]);

    const voiceOf = useCallback((language: Language) => voiceFor(voices, language), [voices]);

    const speak = useCallback(
        (turn: Turn) => {
            const voice = voiceOf(turn.to);
            if (!voice || typeof speechSynthesis === 'undefined') return;
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(turn.translated);
            utterance.voice = voice;
            utterance.lang = voice.lang;
            speechSynthesis.speak(utterance);
        },
        [voiceOf],
    );

    const engineFor = async (): Promise<Engine> => {
        if (!speech) throw new Error('Choose a speech model first.');
        if (engineRef.current?.id === speech.id) return engineRef.current.engine;
        engineRef.current?.engine.dispose();
        engineRef.current = null;
        setLoadPercent(0);
        const engine = await createEngine(speech, setLoadPercent);
        engineRef.current = { id: speech.id, engine };
        return engine;
    };

    const process = async (side: Side, recording: Blob) => {
        const from = languages[side];
        const to = languages[side === 'a' ? 'b' : 'a'];
        const abort = new AbortController();
        abortRef.current = abort;
        try {
            const audio = await decodeFile(recording);
            setPhase(engineRef.current?.id === speech?.id ? 'listening' : 'loading');
            const engine = await engineFor();
            abort.signal.throwIfAborted();
            setPhase('listening');
            const heard = (await engine.transcribe(normalize(audio), from)).trim();
            abort.signal.throwIfAborted();
            if (!heard) {
                toast.info('No speech was heard. Hold the device closer and try again.');
                return;
            }
            setPhase('translating');
            const plan = planText(heard, from);
            const translated = fillPlan(
                plan,
                await translate(translationModel(from, to), from, to, plan.sentences, abort.signal, () => undefined),
            );
            const turn: Turn = { id: nextId.current++, side, from, to, heard, translated };
            setTurns((all) => [...all, turn]);
            if (readAloud) speak(turn);
        } catch (caught) {
            if (abort.signal.aborted) return;
            setError(caught instanceof Error ? caught.message : 'Interpreting failed in this browser.');
        } finally {
            if (abortRef.current === abort) {
                abortRef.current = null;
                setPhase('idle');
                setSpeaker(null);
            }
        }
    };

    const start = async (side: Side) => {
        if (phase !== 'idle' || !ready) return;
        setError('');
        if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: true, noiseSuppression: true },
            });
        } catch {
            setError('The microphone could not be used. Allow it for this site in the browser settings.');
            return;
        }
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        recorder.ondataavailable = (event) => chunks.push(event.data);
        recorder.onstop = () => {
            stream.getTracks().forEach((track) => track.stop());
            recorderRef.current = null;
            void process(side, new Blob(chunks, { type: recorder.mimeType }));
        };
        recorderRef.current = recorder;
        recorder.start();
        setSeconds(0);
        setSpeaker(side);
        setPhase('recording');
    };

    const stop = () => recorderRef.current?.stop();

    const cancel = useCallback(() => {
        const recorder = recorderRef.current;
        if (recorder) {
            recorder.onstop = () => recorder.stream.getTracks().forEach((track) => track.stop());
            recorder.stop();
            recorderRef.current = null;
        }
        abortRef.current?.abort();
        abortRef.current = null;
        setPhase('idle');
        setSpeaker(null);
    }, []);

    const setLanguage = (side: Side, language: Language) =>
        setLanguages(({ a, b }) => {
            // Choosing the other side's language swaps the two, so they never match.
            if (side === 'a') return { a: language, b: b === language ? a : b };
            return { a: a === language ? b : a, b: language };
        });

    const swap = () => setLanguages(({ a, b }) => ({ a: b, b: a }));

    const chooseSpeech = (id: string) => {
        if (id === speechId) return;
        engineRef.current?.engine.dispose();
        engineRef.current = null;
        setChosenSpeech(id);
    };

    return {
        languages,
        setLanguage,
        swap,
        speechOptions,
        speechId,
        speech,
        chooseSpeech,
        translationIds,
        ready,
        phase,
        speaker,
        seconds,
        loadPercent,
        turns,
        clear: () => setTurns([]),
        readAloud,
        setReadAloud,
        voiceOf,
        speak,
        error,
        start: (side: Side) => void start(side),
        stop,
        cancel,
    };
}
