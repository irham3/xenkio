'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { AudioEraserScene } from './audio-eraser-scene';
import { useCallback, useMemo, useState } from 'react';
import { DownloadSimple, WaveSine } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Choice, DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { formatMediaDuration } from '@/features/music-remover/lib/trim';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { save } from '@/lib/batch-download';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { CLEANER_DOWNLOAD_ID, ERASER_MODELS, LONG_FILE_SECONDS, modelDownloadId } from '../constants';
import { useAudioEraser } from '../hooks/use-audio-eraser';
import { exportMix } from '../lib/export';
import { layerGain } from '../lib/layers';
import type { EraserModelId, ExportKind, LayerId } from '../types';
import { initialLevels, LayerMixer, type Level, type Levels } from './layer-mixer';
import { MixPlayer } from './mix-player';

const AUDIO_NAME = /\.(aac|aiff?|flac|m4a|mp3|oga|ogg|opus|wav|wma)$/i;
const VIDEO_NAME = /\.(avi|m4v|mkv|mov|mp4|webm)$/i;
const isMedia = (file: File) =>
    file.type.startsWith('audio/') ||
    file.type.startsWith('video/') ||
    AUDIO_NAME.test(file.name) ||
    VIDEO_NAME.test(file.name);

export function AudioEraser() {
    const tool = useAudioEraser();
    const { file, separation, activity, isVideo } = tool;
    const busy = activity !== null;
    const [levels, setLevels] = useState<Levels>(initialLevels);
    const [kind, setKind] = useState<ExportKind | null>(null);
    const [exporting, setExporting] = useState(false);
    const [lowered, setLowered] = useState<number | null>(null);
    const exportKind: ExportKind = kind ?? (isVideo ? 'video' : 'wav');

    useLeaveGuard(busy, tool.cancel);

    const gains = useMemo(
        () =>
            separation
                ? separation.layers.map((layer) => layerGain(levels[layer.id].percent, levels[layer.id].muted))
                : [],
        [levels, separation],
    );

    const { load } = tool;
    const addFiles = useCallback(
        (files: File[]) => {
            const next = files.find(isMedia);
            if (!next) {
                toast.error('Choose a video or audio file: MP4, MOV, MKV, WebM, MP3, WAV, M4A, FLAC or OGG.');
                return;
            }
            setLevels(initialLevels());
            setKind(null);
            setLowered(null);
            load(next);
        },
        [load],
    );
    const dragging = useWindowDrop(addFiles, !busy);
    const dropzone = useDropzone({
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file: item }) => item)]),
        noDrag: true,
        // Filters the file dialog; a rejected file still reaches `addFiles`, which says why.
        accept: { 'video/*': ['.mkv', '.avi'], 'audio/*': ['.m4a', '.opus', '.flac'] },
        multiple: false,
        disabled: busy,
    });

    const change = (id: LayerId, level: Level) => setLevels((current) => ({ ...current, [id]: level }));

    const download = async () => {
        if (!file || !separation) return;
        setExporting(true);
        setLowered(null);
        try {
            const done = await exportMix(separation, gains, exportKind, file, {
                signal: new AbortController().signal,
                onProgress: () => undefined,
            });
            save(done.blob, done.name);
            setLowered(done.loweredDb > 0.05 ? done.loweredDb : null);
        } catch (problem) {
            toast.error(problem instanceof Error ? problem.message : 'The file could not be saved.');
        } finally {
            setExporting(false);
        }
    };

    const needsEngine = exportKind === 'video' || exportKind === 'mp3';
    const videoOption: [ExportKind, string][] = isVideo ? [['video', 'Video with the new sound']] : [];
    const exportOptions: [ExportKind, string][] = [...videoOption, ['wav', 'WAV'], ['mp3', 'MP3']];
    const long = (tool.duration ?? 0) > LONG_FILE_SECONDS;

    return (
        <div className="w-full space-y-6">
            <section className="space-y-4" aria-label="File">
                {file && <StepHeading step={1}>File</StepHeading>}
                {!file ? (
                    <StartSheet
                        dropzone={dropzone}
                        title={dragging ? 'Let go to add it' : 'Drop a video or audio file here'}
                        hint="MP4, MOV, MKV, WebM, MP3, WAV, M4A, FLAC or OGG. The file stays on this device"
                        action="Choose a file"
                        onFiles={addFiles}
                        disabled={busy}
                        scene={<AudioEraserScene />}
                    />
                ) : (
                    <>
                        <p className="text-sm break-all text-gray-700">
                            {file.name}
                            {tool.duration ? `, ${formatMediaDuration(tool.duration)}` : ''}
                        </p>
                        <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                            <AddFiles
                                dropzone={dropzone}
                                label={dragging ? 'Let go to add it' : 'Choose another file'}
                                disabled={busy}
                            />
                            <DriveLinkImport onFile={(next) => addFiles([next])} />
                        </div>
                    </>
                )}
            </section>

            {file && (
                <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                    <StepHeading step={2}>Split the sound into layers</StepHeading>
                    <ModelPicker
                        legend="Model"
                        hint="Each one splits the sound into voice, background noise and music. The four-instrument models also split the music. Downloaded once, then they work offline."
                        name="eraser-model"
                        value={tool.model}
                        onChange={(id) => tool.setModel(id as EraserModelId)}
                        disabled={busy}
                        options={ERASER_MODELS.map((option) => ({
                            id: option.id,
                            downloadId: modelDownloadId(option.id),
                            label: option.label,
                            detail: option.detail,
                            supported: !option.requiresWebGpu || tool.device.f16,
                        }))}
                    />
                    <DownloadRows
                        ids={[modelDownloadId(tool.model), CLEANER_DOWNLOAD_ID, ...(isVideo ? ['ffmpeg'] : [])]}
                        compact
                    />
                    {long && (
                        <p className="text-sm text-gray-600">
                            This file is long. The layers are held in memory, so a very long file can fail on a device
                            with little of it. Cut it into parts if it does.
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                        <Button className="h-12 px-8" disabled={busy || !tool.ready} onClick={() => void tool.split()}>
                            <WaveSine weight="bold" aria-hidden />
                            {separation ? 'Split again' : 'Split the sound'}
                        </Button>
                    </div>
                    {busy && activity && (
                        <div role="status" className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-sm text-gray-600">
                                    {activity.text}{' '}
                                    <span className="font-mono text-xs">{Math.round(activity.percent)}%</span>
                                </p>
                                <Button size="sm" variant="outline" className="h-11" onClick={tool.cancel}>
                                    Cancel
                                </Button>
                            </div>
                            <Progress
                                value={activity.percent}
                                className="h-2"
                                role="progressbar"
                                aria-label="Progress"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.round(activity.percent)}
                            />
                        </div>
                    )}
                    {tool.error && (
                        <p role="alert" className="text-sm text-red-700">
                            {tool.error}
                        </p>
                    )}
                </section>
            )}

            {file && separation && (
                <section className="panel min-w-0 space-y-6 p-4 sm:p-6">
                    <StepHeading step={3}>Set the volume of each layer</StepHeading>
                    <MixPlayer separation={separation} video={isVideo ? file : null} gains={gains} />
                    <LayerMixer layers={separation.layers} levels={levels} onChange={change} onPreset={setLevels} />
                    <p className="text-sm text-gray-600">
                        At 100% each, the layers add up to the original. Above 100% a layer gets louder. The layers are
                        estimated by AI, so some voice can stay in the music, and some music in the voice.
                    </p>
                </section>
            )}

            {file && separation && (
                <section className="panel space-y-5 p-4 sm:p-6">
                    <StepHeading step={4}>Download</StepHeading>
                    <Choice
                        legend="Save as"
                        name="eraser-export"
                        options={exportOptions}
                        value={exportKind}
                        onChange={setKind}
                    />
                    {exportKind === 'video' && (
                        <p className="text-sm text-gray-600">
                            The picture is copied as it is, without being compressed again. The sound is saved as AAC in
                            an MP4 file.
                        </p>
                    )}
                    {needsEngine && <DownloadRows ids={['ffmpeg']} compact />}
                    <div className="flex flex-wrap items-center gap-3">
                        <Button className="h-12 px-8" disabled={busy || exporting} onClick={() => void download()}>
                            <DownloadSimple weight="bold" aria-hidden />
                            {exporting ? 'Saving' : 'Download'}
                        </Button>
                    </div>
                    {lowered !== null && (
                        <p role="status" className="text-sm text-gray-600">
                            The mix was louder than the format allows, so its volume was lowered by {lowered.toFixed(1)}{' '}
                            dB to keep it from distorting.
                        </p>
                    )}
                    <p className="text-sm text-gray-600">
                        Do not present a recording you changed here as the original, for example in news, evidence or a
                        dispute. Say it was edited where that matters.
                    </p>
                </section>
            )}
        </div>
    );
}
