'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { AudioEraserScene } from './audio-eraser-scene';
import { useCallback, useMemo, useState } from 'react';
import { DownloadSimple, WaveSine } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { Choices } from '@/components/tools/spread';
import { DownloadRows } from '@/components/tools/download-rows';
import { Progress } from '@/components/ui/progress';
import { ModelPicker } from '@/features/meeting-notes/components/model-picker';
import { FilePlayer } from '@/features/audio-editor/components/tape';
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

    if (!file) {
        return (
            <StartSheet
                dropzone={dropzone}
                title={dragging ? 'Let go to add it' : 'Drop a video or audio file here'}
                hint="MP4, MOV, MKV, WebM, MP3, WAV, M4A, FLAC or OGG. The file stays on this device"
                action="Choose a file"
                onFiles={addFiles}
                disabled={busy}
                scene={<AudioEraserScene />}
            />
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="tool-stage min-w-0 space-y-5">
                    {separation ? (
                        <>
                            <MixPlayer separation={separation} video={isVideo ? file : null} gains={gains} />
                            <section className="space-y-4 border-t border-dashed border-gray-300 pt-5">
                                <h2 className="text-xl font-semibold text-ink">Volume of each layer</h2>
                                <LayerMixer
                                    layers={separation.layers}
                                    levels={levels}
                                    onChange={change}
                                    onPreset={setLevels}
                                />
                                <p className="text-[0.9375rem] text-gray-600">
                                    At 100% each, the layers add up to the original. Above 100% a layer gets louder. The
                                    layers are estimated by AI, so some voice can stay in the music, and some music in
                                    the voice.
                                </p>
                            </section>
                        </>
                    ) : (
                        <FilePlayer file={file} video={isVideo} />
                    )}
                    <div className="space-y-2">
                        <p className="text-[0.9375rem] break-all text-gray-600">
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
                    </div>
                </div>

                <div className="min-w-0 space-y-6 tool-side-ruled">
                    <section className="space-y-4">
                        <h2 className="text-xl font-semibold text-ink">Split the sound</h2>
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
                            <p className="text-[0.9375rem] text-gray-600">
                                This file is long. The layers are held in memory, so a very long file can fail on a
                                device with little of it. Cut it into parts if it does.
                            </p>
                        )}
                        <button
                            type="button"
                            className={separation ? 'btn-secondary w-full' : 'btn-primary min-h-12 w-full'}
                            disabled={busy || !tool.ready}
                            onClick={() => void tool.split()}
                        >
                            <WaveSine className="size-4" weight="bold" aria-hidden />
                            {separation ? 'Split again' : 'Split the sound'}
                        </button>
                        {busy && activity && (
                            <div role="status" className="space-y-2">
                                <p className="text-ink">
                                    {activity.text}{' '}
                                    <span className="tabular-nums">{Math.round(activity.percent)}%</span>
                                </p>
                                <Progress
                                    value={activity.percent}
                                    className="h-2"
                                    role="progressbar"
                                    aria-label="Progress"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={Math.round(activity.percent)}
                                />
                                <button type="button" className="btn-secondary w-full" onClick={tool.cancel}>
                                    Cancel
                                </button>
                            </div>
                        )}
                        {tool.error && (
                            <p role="alert" className="text-error-600">
                                {tool.error}
                            </p>
                        )}
                    </section>

                    {separation && (
                        <section className="contents space-y-4">
                            <h2 className="border-t border-dashed border-gray-300 pt-5 text-xl font-semibold text-ink">
                                Download
                            </h2>
                            <Choices
                                legend="Save as"
                                showLegend
                                name="eraser-export"
                                options={exportOptions.map(([value, label]) => ({ value, label }))}
                                value={exportKind}
                                onChange={setKind}
                            />
                            {exportKind === 'video' && (
                                <p className="text-[0.9375rem] text-gray-600">
                                    The picture is copied as it is, without being compressed again. The sound is saved
                                    as AAC in an MP4 file.
                                </p>
                            )}
                            {needsEngine && <DownloadRows ids={['ffmpeg']} compact />}
                            <div className="tool-action">
                                <button
                                    type="button"
                                    className="btn-primary min-h-12 w-full"
                                    disabled={busy || exporting}
                                    onClick={() => void download()}
                                >
                                    <DownloadSimple className="size-4" weight="bold" aria-hidden />
                                    {exporting ? 'Saving' : 'Download'}
                                </button>
                            </div>
                            {lowered !== null && (
                                <p role="status" className="text-[0.9375rem] text-gray-600">
                                    The mix was louder than the format allows, so its volume was lowered by{' '}
                                    {lowered.toFixed(1)} dB to keep it from distorting.
                                </p>
                            )}
                            <p className="text-[0.9375rem] text-gray-600">
                                Do not present a recording you changed here as the original, for example in news,
                                evidence or a dispute. Say it was edited where that matters.
                            </p>
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
}
