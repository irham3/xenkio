'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import type { RecorderResult, RecorderStatus } from '../types';

export interface CaptureSource {
    /** The tracks that get recorded. */
    stream: MediaStream;
    /** Stops every track and audio graph the capture opened. */
    release: () => void;
}

export interface RecordingRequest {
    capture: () => Promise<CaptureSource>;
    /** In order of preference; the browser default is used when none is supported. */
    mimeTypes: string[];
    videoBitsPerSecond?: number;
    filePrefix: string;
    describeError: (error: unknown) => string;
}

interface Session {
    recorder: MediaRecorder;
    release: () => void;
    /** Recorded time before the current segment. */
    bankedMs: number;
    /** Start of the running segment, null while paused. */
    segmentStart: number | null;
}

const elapsedSeconds = ({ bankedMs, segmentStart }: Session) =>
    Math.floor((bankedMs + (segmentStart === null ? 0 : performance.now() - segmentStart)) / 1000);

function fileExtension(mimeType: string): string {
    if (mimeType.includes('mp4')) return mimeType.startsWith('audio/') ? 'm4a' : 'mp4';
    return mimeType.includes('ogg') ? 'ogg' : 'webm';
}

export function useMediaRecorder() {
    const [status, setStatus] = useState<RecorderStatus>('idle');
    const [duration, setDuration] = useState(0);
    const [result, setResult] = useState<RecorderResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);

    const sessionRef = useRef<Session | null>(null);
    // Bumped to abandon a capture that is still waiting on a permission prompt.
    const attemptRef = useRef(0);
    const startingRef = useRef(false);

    const discardSession = useCallback(() => {
        attemptRef.current++;
        const session = sessionRef.current;
        sessionRef.current = null;
        if (!session) return;
        const { recorder } = session;
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.onerror = null;
        if (recorder.state !== 'inactive') recorder.stop();
        session.release();
    }, []);

    useEffect(() => discardSession, [discardSession]);

    // Revokes the previous recording when it is replaced, reset or the page is left.
    const resultUrl = result?.url;
    useEffect(
        () => () => {
            if (resultUrl) URL.revokeObjectURL(resultUrl);
        },
        [resultUrl],
    );

    useEffect(() => {
        if (status !== 'recording') return;
        const timer = setInterval(() => {
            if (sessionRef.current) setDuration(elapsedSeconds(sessionRef.current));
        }, 200);
        return () => clearInterval(timer);
    }, [status]);

    // Closing or reloading the tab would lose a recording in progress.
    useEffect(() => {
        if (status !== 'recording' && status !== 'paused') return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [status]);

    const stopRecording = useCallback(() => {
        const recorder = sessionRef.current?.recorder;
        if (recorder && recorder.state !== 'inactive') recorder.stop();
    }, []);

    const startRecording = useCallback(
        async (request: RecordingRequest) => {
            if (startingRef.current) return;
            startingRef.current = true;
            discardSession();
            const attempt = attemptRef.current;
            setError(null);
            setStatus('starting');

            let source: CaptureSource | null = null;
            try {
                if (typeof MediaRecorder === 'undefined') throw new DOMException('', 'NotSupportedError');
                source = await request.capture();
                if (attempt !== attemptRef.current) {
                    source.release();
                    return;
                }
                const videoTrack = source.stream.getVideoTracks()[0];
                if (videoTrack?.readyState === 'ended') throw new DOMException('', 'NotAllowedError');

                const mimeType = request.mimeTypes.find((type) => MediaRecorder.isTypeSupported(type));
                const recorder = new MediaRecorder(source.stream, {
                    mimeType,
                    videoBitsPerSecond: request.videoBitsPerSecond,
                });
                const session: Session = { recorder, release: source.release, bankedMs: 0, segmentStart: null };
                const chunks: Blob[] = [];

                recorder.ondataavailable = (event) => {
                    if (event.data.size > 0) chunks.push(event.data);
                };
                recorder.onerror = () => setError('Recording stopped because of a browser error.');
                recorder.onstop = () => {
                    const seconds = elapsedSeconds(session);
                    session.release();
                    sessionRef.current = null;
                    setStream(null);
                    const type = recorder.mimeType || mimeType || chunks[0]?.type || '';
                    const blob = new Blob(chunks, { type });
                    if (blob.size === 0) {
                        setError('Nothing was recorded. Try again and record for a little longer.');
                        setStatus('idle');
                        return;
                    }
                    const format = fileExtension(type);
                    setResult({
                        url: URL.createObjectURL(blob),
                        size: blob.size,
                        duration: seconds,
                        fileName: `${request.filePrefix}-${Date.now()}.${format}`,
                        format,
                    });
                    setStatus('stopped');
                };
                // Ending the share from the browser UI must finish the file.
                videoTrack?.addEventListener('ended', () => {
                    if (recorder.state !== 'inactive') recorder.stop();
                });

                recorder.start(1000);
                session.segmentStart = performance.now();
                sessionRef.current = session;
                setStream(source.stream);
                setDuration(0);
                setStatus('recording');
            } catch (cause) {
                source?.release();
                if (attempt !== attemptRef.current) return;
                setError(request.describeError(cause));
                setStatus('idle');
            } finally {
                startingRef.current = false;
            }
        },
        [discardSession],
    );

    const pauseRecording = useCallback(() => {
        const session = sessionRef.current;
        if (session?.recorder.state !== 'recording' || session.segmentStart === null) return;
        session.recorder.pause();
        session.bankedMs += performance.now() - session.segmentStart;
        session.segmentStart = null;
        setDuration(elapsedSeconds(session));
        setStatus('paused');
    }, []);

    const resumeRecording = useCallback(() => {
        const session = sessionRef.current;
        if (session?.recorder.state !== 'paused') return;
        session.recorder.resume();
        session.segmentStart = performance.now();
        setStatus('recording');
    }, []);

    const downloadRecording = useCallback(() => {
        if (!result) return;
        const link = document.createElement('a');
        link.href = result.url;
        link.download = result.fileName;
        link.click();
    }, [result]);

    const resetRecording = useCallback(() => {
        discardSession();
        setResult(null);
        setStream(null);
        setStatus('idle');
        setDuration(0);
        setError(null);
    }, [discardSession]);

    return {
        status,
        duration,
        result,
        error,
        stream,
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
        downloadRecording,
        resetRecording,
    };
}
