'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { StemScene } from './stem-scene';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { FilePlayer } from '@/features/audio-editor/components/tape';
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

    const otherTool = (
        <p className="text-gray-600">
            Only need the voice without the music?{' '}
            <Link href="/tools/music-remover" className="link-action">
                Use the Music Remover
            </Link>
        </p>
    );

    if (!file) {
        return (
            <div className="space-y-4">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a song or video here"
                    hint="MP3, WAV, M4A, FLAC, OGG or MP4"
                    action="Choose a song"
                    inputId="stem-file"
                    onFiles={onDrop}
                    scene={<StemScene />}
                />
                {otherTool}
            </div>
        );
    }

    return (
        <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0 space-y-5">
                <FilePlayer file={file} video={isVideoFile(file)} />
                <p className="break-all text-gray-600">
                    {file.name}
                    {duration ? `, ${formatMediaDuration(duration)}` : ''}
                </p>

                {tracks.length > 0 && (
                    <section className="space-y-4 border-t border-dashed border-gray-300 pt-5" aria-label="Stems">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-ink">
                                {seconds !== null &&
                                    `Split into ${tracks.length} tracks in ${formatMediaDuration(Math.max(1, Math.round(seconds)))}`}
                            </p>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => void downloadAll(tracks, zipName)}
                            >
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                Download all (ZIP)
                            </button>
                        </div>
                        <div className="divide-y divide-dashed divide-gray-300">
                            {tracks.map((track) => (
                                <div key={track.name} className="space-y-2 py-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <h2 className="font-semibold text-ink">{track.label}</h2>
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            aria-label={`Download ${track.label} as WAV`}
                                            onClick={() => save(track.blob, track.name)}
                                        >
                                            WAV
                                        </button>
                                    </div>
                                    <audio controls src={track.url} className="w-full" aria-label={track.label} />
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                    <AddFiles dropzone={dropzone} label="Choose another song" inputId="stem-file" />
                    <DriveLinkImport onFile={(next) => onDrop([next])} />
                </div>
                {otherTool}
            </div>

            <div className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8">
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
                <DownloadRows ids={[musicDownloadId(model), ...(isVideoFile(file) ? ['ffmpeg'] : [])]} compact />

                <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                    <button
                        type="button"
                        className={tracks.length > 0 ? 'btn-secondary w-full' : 'btn-primary min-h-12 w-full'}
                        disabled={!ready || busy}
                        onClick={() => void split()}
                    >
                        {busy ? 'Splitting…' : 'Split into stems'}
                    </button>
                    {busy && (
                        <button type="button" className="btn-secondary w-full" onClick={stop}>
                            Cancel
                        </button>
                    )}
                    {estimate !== null && !busy && (
                        <p className="text-[0.9375rem] text-gray-600">
                            About {formatMediaDuration(estimate)} on a recent laptop
                            {backend === 'wasm' ? ' without WebGPU' : ''}.
                        </p>
                    )}
                    {status && (
                        <div role="status" className="space-y-2">
                            <progress className="w-full accent-primary" max={100} value={status.percent} />
                            <p className="text-gray-600">{status.text}</p>
                        </div>
                    )}
                    {error && (
                        <p role="alert" className="font-medium text-error-600">
                            {error}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
