'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { StemScene } from './stem-scene';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { downloadAll, save } from '@/lib/batch-download';
import { assertDownloaded } from '@/lib/downloads';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { musicDownloadId, STEM_MODEL_LIST, STEM_MODELS, STEMS } from '../constants';
import { decodeMedia, isVideoFile, probeMediaDuration } from '../lib/media';
import { formatMediaDuration } from '../lib/trim';
import { encodeWav, sumChannels } from '../lib/wav';
import type { BackendMode, StemModelId, WorkerRequest, WorkerResponse } from '../types';

interface Track {
    name: string;
    label: string;
    blob: Blob;
    url: string;
}

const LABELS: Record<(typeof STEMS)[number], string> = {
    vocals: 'Vocals',
    drums: 'Drums',
    bass: 'Bass',
    other: 'Other instruments',
};

const FULL_TRACK = { startSec: 0, endSec: null };

/** The stems the player and the ZIP offer: the four the model answers with, and the song without the voice. */
function toTracks(channels: Float32Array[], sampleRate: number, baseName: string): Track[] {
    const stems = STEMS.map((_, i) => channels.slice(i * 2, i * 2 + 2));
    const track = (suffix: string, label: string, audio: Float32Array[]): Track => {
        const blob = new Blob([encodeWav(audio, sampleRate)], { type: 'audio/wav' });
        return { name: `${baseName}_${suffix}.wav`, label, blob, url: URL.createObjectURL(blob) };
    };
    return [
        ...(['vocals', 'drums', 'bass', 'other'] as const).map((stem) =>
            track(stem, LABELS[stem], stems[STEMS.indexOf(stem)]),
        ),
        track('instrumental', 'Instrumental (no vocals)', sumChannels(stems.filter((_, i) => STEMS[i] !== 'vocals'))),
    ];
}

export function StemSplitter() {
    const [model, setModel] = useState<StemModelId>('stems-umx');
    const [backend, setBackend] = useState<BackendMode>('wasm');
    const [file, setFile] = useState<File | null>(null);
    const [duration, setDuration] = useState<number | null>(null);
    const [status, setStatus] = useState<{ text: string; percent: number } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [tracks, setTracks] = useState<Track[]>([]);
    const [seconds, setSeconds] = useState<number | null>(null);
    const worker = useRef<Worker | null>(null);
    const job = useRef(0);
    const ready = useDownloaded(musicDownloadId(model));
    const busy = status !== null;

    useEffect(() => {
        void detectDevice().then((device) => setBackend(device.gpu ? 'webgpu' : 'wasm'));
        return () => worker.current?.terminate();
    }, []);

    useEffect(() => () => tracks.forEach((track) => URL.revokeObjectURL(track.url)), [tracks]);

    const stop = useCallback(() => {
        job.current += 1;
        worker.current?.terminate();
        worker.current = null;
        setStatus(null);
    }, []);

    const onDrop = useCallback(
        ([next]: File[]) => {
            if (!next) return;
            stop();
            setFile(next);
            setTracks([]);
            setSeconds(null);
            setError(null);
            setDuration(null);
            void probeMediaDuration(next).then(setDuration);
        },
        [stop],
    );
    // Filters the file dialog; a rejected file still goes on, and reading it says why it failed.
    const dropzone = useDropzone({
        onDrop: (accepted, rejected) => onDrop([...accepted, ...rejected.map((item) => item.file)]),
        accept: { 'video/*': ['.mkv', '.avi'], 'audio/*': ['.m4a', '.opus', '.flac'] },
        multiple: false,
    });

    const split = async () => {
        if (!file) return;
        stop();
        const id = job.current;
        const started = performance.now();
        setError(null);
        setTracks([]);
        setStatus({ text: 'Reading the audio…', percent: 0 });
        const fail = (message: string) => {
            if (id !== job.current) return;
            stop();
            setError(message);
        };
        try {
            await assertDownloaded(musicDownloadId(model));
            const { channels } = await decodeMedia(file, 44100, 2, FULL_TRACK);
            if (!channels[0]?.length) throw new Error('No audio was found in this file.');
            if (id !== job.current) return;
            const next = new Worker(new URL('../lib/music-remover.worker.ts', import.meta.url), { type: 'module' });
            worker.current = next;
            next.onerror = () => fail('The separation stopped unexpectedly. The song may be too long for this device.');
            next.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
                if (data.type === 'STATUS') setStatus({ text: data.text, percent: 0 });
                else if (data.type === 'PROGRESS') setStatus({ text: data.text, percent: data.percent });
                else if (data.type === 'ERROR') fail(data.error);
                else {
                    setTracks(toTracks(data.channels, data.sampleRate, file.name.replace(/\.[^.]+$/, '')));
                    setSeconds((performance.now() - started) / 1000);
                    stop();
                }
            };
            const request: WorkerRequest = { type: 'PROCESS', modelKey: model, backendMode: backend, channels };
            next.postMessage(request);
        } catch (cause) {
            fail(cause instanceof Error ? cause.message : 'The file could not be read.');
        }
    };

    const estimate = duration ? Math.max(1, Math.round(duration * STEM_MODELS[model].speed[backend])) : null;
    const zipName = `${file?.name.replace(/\.[^.]+$/, '') ?? 'song'}_stems.zip`;

    return (
        <div className="w-full space-y-5">
            {!file ? (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a song or video here"
                    hint="MP3, WAV, M4A, FLAC, OGG or MP4"
                    action="Choose a song"
                    inputId="stem-file"
                    onFiles={onDrop}
                    scene={<StemScene />}
                />
            ) : (
                <div className="space-y-2">
                    <p className="text-sm break-all text-gray-700">
                        {file.name}
                        {duration ? `, ${formatMediaDuration(duration)}` : ''}
                    </p>
                    <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                        <AddFiles dropzone={dropzone} label="Choose another song" inputId="stem-file" />
                        <DriveLinkImport onFile={(next) => onDrop([next])} />
                    </div>
                </div>
            )}

            <ModelPicker
                legend="Model"
                hint="Both split a song into vocals, drums, bass and the rest. Downloaded once."
                name="stem-model"
                value={model}
                onChange={(id) => setModel(id as StemModelId)}
                disabled={busy}
                options={STEM_MODEL_LIST.map((spec) => ({
                    id: spec.id,
                    downloadId: musicDownloadId(spec.id),
                    label: spec.label,
                    detail: spec.description,
                    supported: true,
                }))}
            />
            <DownloadRows ids={[musicDownloadId(model), ...(file && isVideoFile(file) ? ['ffmpeg'] : [])]} compact />

            <div className="flex flex-wrap items-center gap-3">
                <Button type="button" size="lg" disabled={!file || !ready || busy} onClick={() => void split()}>
                    {busy ? 'Splitting…' : 'Split into stems'}
                </Button>
                {busy && (
                    <Button type="button" variant="outline" size="lg" onClick={stop}>
                        Cancel
                    </Button>
                )}
                {estimate !== null && !busy && (
                    <p className="text-sm text-gray-600">
                        About {formatMediaDuration(estimate)} on a recent laptop
                        {backend === 'wasm' ? ' without WebGPU' : ''}.
                    </p>
                )}
            </div>

            {status && (
                <div role="status" className="space-y-2">
                    <progress className="w-full" max={100} value={status.percent} />
                    <p className="text-sm text-gray-600">{status.text}</p>
                </div>
            )}
            {error && (
                <p role="alert" className="text-sm font-medium text-red-600">
                    {error}
                </p>
            )}

            {tracks.length > 0 && (
                <section className="panel space-y-4 p-5" aria-label="Stems">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-gray-600">
                            {seconds !== null && `Split in ${formatMediaDuration(Math.max(1, Math.round(seconds)))}.`}
                        </p>
                        <Button type="button" onClick={() => void downloadAll(tracks, zipName)}>
                            <DownloadSimple className="mr-2 size-4" weight="bold" />
                            Download all (ZIP)
                        </Button>
                    </div>
                    {tracks.map((track) => (
                        <div key={track.name} className="space-y-1">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-sm font-semibold text-ink">{track.label}</h2>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    aria-label={`Download ${track.label} as WAV`}
                                    onClick={() => save(track.blob, track.name)}
                                >
                                    WAV
                                </Button>
                            </div>
                            <audio controls src={track.url} className="w-full" aria-label={track.label} />
                        </div>
                    ))}
                </section>
            )}

            <p className="text-center text-sm text-gray-600">
                Only need the voice without the music?{' '}
                <Link href="/tools/music-remover" className="font-semibold text-brand underline">
                    Use the Music Remover
                </Link>
            </p>
        </div>
    );
}
