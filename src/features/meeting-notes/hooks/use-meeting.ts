'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useLeaveGuard } from '@/lib/leave-guard';
import { decodeFile, normalize, SAMPLE_RATE, Track, toWav } from '../lib/audio';
import { createBuiltinWriter } from '../lib/builtin-ai';
import { startCapture, type Capture, type Sources } from '../lib/capture';
import { createEngine, type Engine } from '../lib/engine';
import { speakerModel, type ModelOption } from '../lib/models';
import { createOllama, OLLAMA_CHUNK_CHARS } from '../lib/ollama';
import { chunkLines, notesPrompt, pointsPrompt, transcriptLines, visibleReply, type NotesLanguage } from '../lib/notes';
import { Segmenter } from '../lib/segmenter';
import { clusterVoices } from '../lib/speakers';
import { groupWindows, spreadText, unheard, type Window } from '../lib/windows';
import type { Channel, Segment } from '../types';

export type Phase = 'idle' | 'starting' | 'recording' | 'paused' | 'processing' | 'review';

export interface Task {
    label: string;
    /** Null while the length is unknown. */
    percent: number | null;
}

export interface RunSettings {
    language: string;
    /** Writes text while recording; null transcribes after. */
    live: ModelOption | null;
    /** Rewrites the transcript after recording; null keeps the live text. */
    final: ModelOption | null;
    separateSpeakers: boolean;
    /** Undefined counts the voices automatically. */
    speakerCount?: number;
}

/** Voice matching is unreliable on very short sentences; they follow their neighbour instead. */
const MIN_VOICE_SECONDS = 1.2;
const PARTIAL_EVERY_MS = 2500;
/** On less audio than this the model makes words up. */
const MIN_PARTIAL_SECONDS = 1.5;

/** Who writes the notes: a model this site downloaded, one in Ollama, or the browser's own for a language. */
export type NotesWriter = { model: ModelOption } | { ollama: string } | { builtin: string };

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

function describeStartError(error: unknown): string {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
        return 'Microphone or screen sharing was cancelled or blocked.';
    }
    return message(error);
}

const channelName: Record<Channel, string> = { mic: 'You', call: 'Others', file: 'Speaker 1' };

export function useMeeting() {
    const [phase, setPhase] = useState<Phase>('idle');
    const [segments, setSegments] = useState<Segment[]>([]);
    const [names, setNames] = useState<Record<string, string>>({});
    const [partial, setPartial] = useState('');
    const [elapsed, setElapsed] = useState(0);
    const [level, setLevel] = useState(0);
    const [task, setTask] = useState<Task | null>(null);
    const [liveStatus, setLiveStatus] = useState('');
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [notes, setNotes] = useState('');
    const [writing, setWriting] = useState(false);
    useLeaveGuard(phase !== 'idle' || writing);

    /** Raised by reset and unmount, so work from an earlier meeting stops writing into this one. */
    const run = useRef(0);
    const capture = useRef<Capture | null>(null);
    const engine = useRef<Engine | null>(null);
    const notesModel = useRef<Pick<Engine, 'dispose'> | null>(null);
    const tracks = useRef(new Map<Channel, Track>());
    const segmenters = useRef(new Map<Channel, Segmenter>());
    const list = useRef<Segment[]>([]);
    const settings = useRef<RunSettings | null>(null);
    const liveQueue = useRef<Promise<void>>(Promise.resolve());
    const pendingPartial = useRef(false);
    const lastPartial = useRef(0);
    const nextId = useRef(0);
    /** Set when a better model will rewrite everything, so waiting live work can be dropped. */
    const skipLive = useRef(false);
    /** Raised to abandon the notes being written. */
    const writing_ = useRef(0);

    const publish = useCallback(() => setSegments([...list.current]), []);

    const release = useCallback(() => {
        capture.current?.stop();
        capture.current = null;
        engine.current?.dispose();
        engine.current = null;
        notesModel.current?.dispose();
        notesModel.current = null;
    }, []);

    useEffect(
        () => () => {
            run.current++;
            release();
        },
        [release],
    );

    useEffect(
        () => () => {
            if (audioUrl) URL.revokeObjectURL(audioUrl);
        },
        [audioUrl],
    );

    const reset = useCallback(() => {
        run.current++;
        release();
        tracks.current.clear();
        segmenters.current.clear();
        list.current = [];
        liveQueue.current = Promise.resolve();
        pendingPartial.current = false;
        nextId.current = 0;
        skipLive.current = false;
        setPhase('idle');
        setSegments([]);
        setNames({});
        setPartial('');
        setElapsed(0);
        setLevel(0);
        setTask(null);
        setLiveStatus('');
        setAudioUrl(null);
        setNotes('');
        setWriting(false);
    }, [release]);

    const transcribeSegment = useCallback(
        async (segment: Segment, model: Engine, language: string) => {
            const track = tracks.current.get(segment.channel);
            if (track)
                segment.text = await model.transcribe(normalize(track.slice(segment.start, segment.end)), language);
            publish();
        },
        [publish],
    );

    /** The better pass after recording, several sentences at a time so the model has their context. */
    const transcribeWindow = useCallback(
        async (window: Window, model: Engine, language: string) => {
            const track = tracks.current.get(window.segments[0].channel);
            if (!track) return;
            const audio = normalize(track.slice(window.start, window.end));
            const chunks = await model.transcribeTimed(audio, language);
            const texts = spreadText(window, chunks);
            window.segments.forEach((segment, i) => (segment.text = texts[i]));
            publish();
            for (const segment of unheard(window, chunks)) await transcribeSegment(segment, model, language);
        },
        [publish, transcribeSegment],
    );

    /** Adds samples to a channel, cutting finished sentences and queueing them for live text. */
    const feed = useCallback(
        (channel: Channel, samples: Float32Array) => {
            let track = tracks.current.get(channel);
            if (!track) tracks.current.set(channel, (track = new Track()));
            track.append(samples);
            let segmenter = segmenters.current.get(channel);
            if (!segmenter) {
                segmenter = new Segmenter(({ start, end }) => {
                    const segment: Segment = { id: nextId.current++, channel, start, end, text: '', speaker: channel };
                    list.current.push(segment);
                    list.current.sort((a, b) => a.start - b.start);
                    publish();
                    const id = run.current;
                    liveQueue.current = liveQueue.current
                        .then(async () => {
                            const model = engine.current;
                            if (id !== run.current || skipLive.current || !model || !settings.current) return;
                            await transcribeSegment(segment, model, settings.current.language);
                            setPartial('');
                        })
                        .catch((error: unknown) => {
                            if (id === run.current) setLiveStatus(`Live text stopped: ${message(error)}`);
                        });
                });
                segmenters.current.set(channel, segmenter);
            }
            segmenter.push(samples);
        },
        [publish, transcribeSegment],
    );

    const showPartial = useCallback(() => {
        const model = engine.current;
        if (!model || pendingPartial.current || !settings.current) return;
        if (performance.now() - lastPartial.current < PARTIAL_EVERY_MS) return;
        for (const [channel, segmenter] of segmenters.current) {
            const open = segmenter.current();
            const track = tracks.current.get(channel);
            if (!open || !track || open.end - open.start < MIN_PARTIAL_SECONDS) continue;
            pendingPartial.current = true;
            lastPartial.current = performance.now();
            void model
                .transcribe(normalize(track.slice(open.start, open.end)), settings.current.language)
                .then((text) => {
                    // Skip a guess for a sentence that has since been finished.
                    if (segmenter.current()?.start === open.start) setPartial(text);
                })
                .catch(() => undefined)
                .finally(() => (pendingPartial.current = false));
            return;
        }
    }, []);

    const assignSpeakers = useCallback(
        async (id: number, options: RunSettings) => {
            const separable = list.current.filter((s) => s.channel !== 'mic' || !tracks.current.has('call'));
            const voiced = separable.filter((s) => s.end - s.start >= MIN_VOICE_SECONDS);
            if (voiced.length < 2) return;
            const loading = 'Loading the voice model';
            setTask({ label: loading, percent: 0 });
            const model = await createEngine(speakerModel(), (percent) => setTask({ label: loading, percent }));
            engine.current = model;
            const vectors: Float32Array[] = [];
            for (const [i, segment] of voiced.entries()) {
                if (id !== run.current) return;
                setTask({ label: 'Telling voices apart', percent: Math.round((i / voiced.length) * 100) });
                const track = tracks.current.get(segment.channel);
                if (track) vectors.push(await model.embed(track.slice(segment.start, segment.end)));
            }
            model.dispose();
            const labels = clusterVoices(vectors, options.speakerCount);
            voiced.forEach((segment, i) => (segment.speaker = `voice-${labels[i] + 1}`));
            let last = voiced[0].speaker;
            for (const segment of separable) {
                if (voiced.includes(segment)) last = segment.speaker;
                else segment.speaker = last;
            }
            setNames((current) => {
                const next = { ...current };
                for (const label of new Set(labels)) next[`voice-${label + 1}`] ??= `Speaker ${label + 1}`;
                return next;
            });
            publish();
        },
        [publish],
    );

    /** Everything after the audio has ended: remaining text, the better pass and the voices. */
    const finish = useCallback(
        async (id: number) => {
            const options = settings.current;
            if (!options) return;
            setPhase('processing');
            setPartial('');
            segmenters.current.forEach((segmenter) => segmenter.flush());
            if (tracks.current.size > 0) setAudioUrl(URL.createObjectURL(toWav([...tracks.current.values()])));
            skipLive.current = options.final !== null && options.final.id !== options.live?.id;
            let failed = false;
            try {
                // Waiting for the live model is pointless when a better one rewrites everything.
                if (!skipLive.current) {
                    setTask({ label: 'Finishing the live text', percent: null });
                    await liveQueue.current;
                }
                if (id !== run.current) return;

                const missing = list.current.some((s) => !s.text);
                const model = options.final ?? (missing ? options.live : null);
                if (model && (model.id !== options.live?.id || missing)) {
                    engine.current?.dispose();
                    const loading = `Loading the ${model.label.toLowerCase()} speech model`;
                    setTask({ label: loading, percent: 0 });
                    const asr = await createEngine(model, (percent) => setTask({ label: loading, percent }));
                    if (id !== run.current) return asr.dispose();
                    engine.current = asr;
                    const windows = groupWindows(list.current);
                    for (const [i, window] of windows.entries()) {
                        if (id !== run.current) return;
                        setTask({ label: 'Writing the transcript', percent: Math.round((i / windows.length) * 100) });
                        await transcribeWindow(window, asr, options.language);
                    }
                }
                engine.current?.dispose();
                if (options.separateSpeakers) await assignSpeakers(id, options);
            } catch (error) {
                if (id !== run.current) return;
                failed = true;
                toast.error('Processing stopped early', {
                    description: `${message(error)} You can use "Transcribe again" below.`,
                });
            }
            if (id !== run.current) return;
            engine.current?.dispose();
            engine.current = null;
            // After a failure the empty sentences stay, so they can be transcribed again.
            if (!failed) list.current = list.current.filter((s) => s.text);
            publish();
            setTask(null);
            setPhase('review');
            if (list.current.length === 0) toast.info('No speech was recognised');
        },
        [assignSpeakers, publish, transcribeWindow],
    );

    const begin = useCallback(
        (options: RunSettings) => {
            reset();
            settings.current = options;
            setNames({ ...channelName });
            return run.current;
        },
        [reset],
    );

    const loadLive = useCallback((id: number, model: ModelOption) => {
        setLiveStatus('Loading the live model…');
        // Queued first, so sentences spoken while it loads are written once it is ready.
        liveQueue.current = createEngine(model, (percent) => setLiveStatus(`Loading the live model: ${percent}%`)).then(
            (created) => {
                if (id !== run.current || skipLive.current) return created.dispose();
                engine.current = created;
                setLiveStatus('');
            },
            (error: unknown) => {
                if (id === run.current) setLiveStatus(`Live text is unavailable: ${message(error)}`);
            },
        );
    }, []);

    const stop = useCallback(() => {
        if (!capture.current) return;
        capture.current.stop();
        capture.current = null;
        setLevel(0);
        void finish(run.current);
    }, [finish]);

    const record = useCallback(
        async (options: RunSettings, sources: Sources) => {
            const id = begin(options);
            setPhase('starting');
            let samplesSeen = 0;
            try {
                const created = await startCapture(
                    sources,
                    (channel, samples) => {
                        if (id !== run.current) return;
                        feed(channel, samples);
                        // The clock follows the first source, so it stops while paused.
                        const track = tracks.current.values().next().value;
                        if (track && track.length - samplesSeen >= SAMPLE_RATE / 5) {
                            samplesSeen = track.length;
                            setElapsed(track.length / SAMPLE_RATE);
                            const recent = track.slice(
                                (track.length - SAMPLE_RATE / 5) / SAMPLE_RATE,
                                track.length / SAMPLE_RATE,
                            );
                            let peak = 0;
                            for (const value of recent) peak = Math.max(peak, Math.abs(value));
                            setLevel(peak);
                            showPartial();
                        }
                    },
                    () => stop(),
                );
                if (id !== run.current) return created.stop();
                capture.current = created;
                setPhase('recording');
                if (options.live) loadLive(id, options.live);
            } catch (error) {
                if (id !== run.current) return;
                setPhase('idle');
                toast.error('Could not start recording', { description: describeStartError(error) });
            }
        },
        [begin, feed, loadLive, showPartial, stop],
    );

    const togglePause = useCallback(() => {
        const paused = phase === 'recording';
        capture.current?.pause(paused);
        setPhase(paused ? 'paused' : 'recording');
    }, [phase]);

    const openFile = useCallback(
        async (file: Blob, options: RunSettings) => {
            // A file has no live pass: the better model, or else the live one, transcribes it once.
            const id = begin({ ...options, live: null, final: options.final ?? options.live });
            setPhase('processing');
            setTask({ label: 'Reading the audio', percent: null });
            try {
                const audio = await decodeFile(file);
                if (id !== run.current) return;
                feed('file', audio);
                setElapsed(audio.length / SAMPLE_RATE);
                await finish(id);
            } catch {
                if (id !== run.current) return;
                reset();
                toast.error('Could not read audio from this file', {
                    description: 'It may have no audio track, use a format this browser cannot play or be too large.',
                });
            }
        },
        [begin, feed, finish, reset],
    );

    /** Rewrites the whole transcript from the recording with another speech model. */
    const retranscribe = useCallback(
        (model: ModelOption) => {
            if (!settings.current) return;
            settings.current = { ...settings.current, live: null, final: model };
            void finish(run.current);
        },
        [finish],
    );

    const stopNotes = useCallback(() => {
        writing_.current++;
        notesModel.current?.dispose();
        notesModel.current = null;
        setWriting(false);
        setTask(null);
    }, []);

    const writeNotes = useCallback(
        async (writer: NotesWriter, language: NotesLanguage) => {
            const id = run.current;
            const attempt = ++writing_.current;
            const stale = () => id !== run.current || attempt !== writing_.current;
            setWriting(true);
            try {
                let llm: Pick<Engine, 'generate' | 'dispose'>;
                if ('ollama' in writer) {
                    llm = createOllama(writer.ollama);
                } else if ('builtin' in writer) {
                    llm = await createBuiltinWriter(writer.builtin);
                } else {
                    const loading = 'Loading the notes model';
                    setTask({ label: loading, percent: 0 });
                    llm = await createEngine(writer.model, (percent) => setTask({ label: loading, percent }));
                }
                if (stale()) return llm.dispose();
                notesModel.current = llm;
                let draft = '';
                const stream = (text: string) => {
                    draft += text;
                    if (!stale()) setNotes(visibleReply(draft));
                };
                const chunks = chunkLines(
                    transcriptLines(list.current, { ...channelName, ...names }),
                    'ollama' in writer ? OLLAMA_CHUNK_CHARS : undefined,
                );
                let source = chunks.join('\n');
                if (chunks.length > 1) {
                    const points: string[] = [];
                    for (const [i, chunk] of chunks.entries()) {
                        setTask({ label: `Reading part ${i + 1} of ${chunks.length}`, percent: null });
                        points.push(await llm.generate(pointsPrompt(chunk, language), 300, () => undefined));
                    }
                    source = points.join('\n');
                }
                setTask({ label: 'Writing the notes', percent: null });
                const result = await llm.generate(notesPrompt(source, language), 800, stream);
                if (!stale()) setNotes(result);
            } catch (error) {
                if (!stale()) toast.error('Could not write the notes', { description: message(error) });
            } finally {
                if (!stale()) {
                    notesModel.current?.dispose();
                    notesModel.current = null;
                    setWriting(false);
                    setTask(null);
                }
            }
        },
        [names],
    );

    return {
        phase,
        segments,
        names,
        partial,
        elapsed,
        level,
        task,
        liveStatus,
        audioUrl,
        notes,
        writing,
        record,
        stop,
        togglePause,
        openFile,
        writeNotes,
        stopNotes,
        retranscribe,
        reset,
        setNotes,
        renameSpeaker: (key: string, name: string) => setNames((current) => ({ ...current, [key]: name })),
        editSegment: (segmentId: number, changes: Partial<Pick<Segment, 'text' | 'speaker'>>) => {
            const segment = list.current.find((s) => s.id === segmentId);
            if (!segment) return;
            Object.assign(segment, changes);
            publish();
        },
    };
}

export type Meeting = ReturnType<typeof useMeeting>;
