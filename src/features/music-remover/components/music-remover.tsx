'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { FilePlayer } from '@/features/audio-editor/components/tape';
import { Progress } from '@/components/ui/progress';
import { VoiceScene } from './voice-scene';
import { DownloadSimple, Play, Waveform, X } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useCallback } from 'react';
import { DownloadRows } from '@/components/tools/download-rows';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { MODEL_LIST, MODEL_SPECS, musicDownloadId } from '../constants';
import { useMusicRemover } from '../hooks/use-music-remover';
import { isVideoFile } from '../lib/media';
import { formatMediaDuration } from '../lib/trim';
import type { BackendMode, ExportFormat, MusicRemoverModelId } from '../types';
import { AbPreviewPlayer } from './ab-preview-player';

export function MusicRemover() {
    const {
        queue,
        activeIndex,
        activeItem,
        activeResult,
        modelId,
        setModelId,
        hasWebGpu,
        backend,
        setBackend,
        modelReady,
        trimStart,
        setTrimStart,
        trimEnd,
        setTrimEnd,
        trimValidation,
        isProcessing,
        progress,
        statusText,
        elapsedText,
        errorText,
        abMode,
        setAbMode,
        strength,
        setStrength,
        exportFormat,
        setExportFormat,
        isExporting,
        addFiles,
        selectItem,
        removeItem,
        startProcessing,
        cancelProcessing,
        downloadResult,
        downloadAllDone,
    } = useMusicRemover();

    const onDrop = useCallback(
        (acceptedFiles: File[]) => {
            addFiles(acceptedFiles, queue.length > 0);
        },
        [addFiles, queue.length],
    );

    const dropzone = useDropzone({
        onDrop,
        disabled: isProcessing,
        multiple: true,
        noClick: queue.length > 0,
    });
    const selectedModel = MODEL_SPECS[modelId];
    const doneCount = queue.filter((item) => item.status === 'done' && item.result !== null).length;

    if (queue.length === 0) {
        return (
            <div className="space-y-4">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop songs or videos here"
                    hint="MP3, WAV, M4A, OGG, FLAC, MP4, MOV, MKV or WebM, as many as you like"
                    action="Choose files"
                    onFiles={onDrop}
                    scene={<VoiceScene />}
                />
                <StemsLink />
            </div>
        );
    }

    return (
        <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0 space-y-5">
                {activeItem && !activeResult && (
                    <FilePlayer key={activeItem.id} file={activeItem.file} video={isVideoFile(activeItem.file)} />
                )}

                {activeResult && (
                    <section className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-xl font-semibold text-ink">
                                {activeResult.isQuickPreview15 ? '15 s preview ready' : 'Music removed'}
                            </h2>
                            {activeResult.isQuickPreview15 && (
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    disabled={isProcessing}
                                    onClick={() => {
                                        setTrimStart('');
                                        setTrimEnd('');
                                        void startProcessing(false);
                                    }}
                                >
                                    Process full file
                                </button>
                            )}
                        </div>
                        <AbPreviewPlayer
                            result={activeResult}
                            abMode={abMode}
                            onAbModeChange={setAbMode}
                            strength={strength}
                            onStrengthChange={setStrength}
                        />
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                            <Select
                                value={activeResult.isVideo ? exportFormat : 'wav'}
                                onValueChange={(v) => setExportFormat(v as ExportFormat)}
                                disabled={!activeResult.isVideo || isExporting}
                            >
                                <SelectTrigger aria-label="Format" className="h-11 w-56">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {activeResult.isVideo && (
                                        <SelectItem value="mp4">MP4 video, clean audio</SelectItem>
                                    )}
                                    <SelectItem value="wav">WAV audio, lossless</SelectItem>
                                </SelectContent>
                            </Select>
                            <button
                                type="button"
                                className="btn-primary min-h-12 px-8"
                                disabled={isExporting}
                                onClick={() =>
                                    void downloadResult(activeResult, activeResult.isVideo ? exportFormat : 'wav')
                                }
                            >
                                <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                {isExporting ? 'Exporting…' : 'Download result'}
                            </button>
                        </div>
                    </section>
                )}

                <ul aria-label="Files" className="divide-y divide-dashed divide-gray-300">
                    {queue.map((item, idx) => (
                        <li key={item.id} className="flex items-center justify-between gap-3 py-1">
                            <button
                                type="button"
                                aria-current={idx === activeIndex}
                                onClick={() => selectItem(idx)}
                                className="min-h-11 min-w-0 flex-1 py-1 text-left"
                            >
                                <span className={cn('block truncate text-ink', idx === activeIndex && 'font-semibold')}>
                                    {item.file.name}
                                </span>
                                <span className="block text-[0.9375rem] text-gray-600">
                                    {isVideoFile(item.file) ? 'Video' : 'Audio'},{' '}
                                    {(item.file.size / (1024 * 1024)).toFixed(1)} MB
                                    {item.durationSec !== null ? `, ${formatMediaDuration(item.durationSec)}` : ''}
                                </span>
                            </button>
                            <span className={cn('shrink-0 text-gray-600', item.status === 'error' && 'text-error-600')}>
                                {item.status === 'done'
                                    ? 'Done'
                                    : item.status === 'processing'
                                      ? `${item.progress}%`
                                      : item.status === 'error'
                                        ? 'Failed'
                                        : 'Queued'}
                            </span>
                            {!isProcessing && (
                                <button
                                    type="button"
                                    aria-label={`Remove ${item.file.name}`}
                                    onClick={() => removeItem(idx)}
                                    className="grid size-11 shrink-0 place-items-center text-error-600"
                                >
                                    <X className="size-4" weight="bold" aria-hidden="true" />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
                <AddFiles
                    dropzone={dropzone}
                    label="Add more files"
                    disabled={isProcessing}
                    drive={{ onFiles: onDrop }}
                />
                <StemsLink />
            </div>

            <div className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8">
                <section className="space-y-4">
                    <h2 className="text-xl font-semibold text-ink">Settings</h2>
                    <div className="space-y-1.5">
                        <Label htmlFor="music-remover-model">AI separation model</Label>
                        <Select
                            value={modelId}
                            onValueChange={(value) => setModelId(value as MusicRemoverModelId)}
                            disabled={isProcessing}
                        >
                            <SelectTrigger id="music-remover-model">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {MODEL_LIST.map((spec) => (
                                    <SelectItem
                                        key={spec.id}
                                        value={spec.id}
                                        disabled={spec.requiresWebGpu && !hasWebGpu}
                                    >
                                        {spec.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-[0.9375rem] text-gray-600">{selectedModel.description}</p>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="music-remover-backend">Compute backend</Label>
                        <Select
                            value={selectedModel.requiresWebGpu ? 'webgpu' : backend}
                            onValueChange={(value) => setBackend(value as BackendMode)}
                            disabled={isProcessing || selectedModel.requiresWebGpu}
                        >
                            <SelectTrigger id="music-remover-backend">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="wasm">WebAssembly (CPU, most compatible)</SelectItem>
                                <SelectItem value="webgpu">WebGPU (GPU, faster if supported)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <DownloadRows
                        ids={[
                            musicDownloadId(modelId),
                            ...(queue.some((item) => isVideoFile(item.file) || item.status === 'error')
                                ? ['ffmpeg']
                                : []),
                        ]}
                        compact
                    />
                </section>

                {activeItem && (
                    <section className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                        <h2 className="text-xl font-semibold text-ink">Only part of it</h2>
                        <div className="flex flex-wrap gap-x-5">
                            <button
                                type="button"
                                className="link-action"
                                disabled={isProcessing}
                                onClick={() => {
                                    setTrimStart('');
                                    setTrimEnd('');
                                }}
                            >
                                Full file
                            </button>
                            <button
                                type="button"
                                className="link-action"
                                disabled={isProcessing}
                                onClick={() => {
                                    setTrimStart('00:00');
                                    setTrimEnd('00:15');
                                }}
                            >
                                First 15 s
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label htmlFor="trim-start">Start</Label>
                                <input
                                    id="trim-start"
                                    type="text"
                                    value={trimStart}
                                    onChange={(e) => setTrimStart(e.target.value)}
                                    disabled={isProcessing}
                                    placeholder="00:00"
                                    className="field"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="trim-end">End</Label>
                                <input
                                    id="trim-end"
                                    type="text"
                                    value={trimEnd}
                                    onChange={(e) => setTrimEnd(e.target.value)}
                                    disabled={isProcessing}
                                    placeholder={
                                        activeItem.durationSec !== null
                                            ? formatMediaDuration(activeItem.durationSec)
                                            : 'End'
                                    }
                                    className="field"
                                />
                            </div>
                        </div>
                        <p className="text-[0.9375rem] text-gray-600">
                            MM:SS or seconds. A blank end means the end of the file.
                        </p>
                        {!trimValidation.valid && (
                            <p role="alert" className="font-medium text-error-600">
                                {trimValidation.error}
                            </p>
                        )}
                    </section>
                )}

                <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                    <button
                        type="button"
                        className={activeResult ? 'btn-secondary w-full' : 'btn-primary min-h-12 w-full'}
                        disabled={isProcessing || !trimValidation.valid || !modelReady}
                        onClick={() => void startProcessing(false)}
                    >
                        <Waveform className="size-4" weight="bold" aria-hidden="true" />
                        {isProcessing
                            ? 'Processing…'
                            : queue.length > 1
                              ? `Remove music (${queue.length} files)`
                              : 'Remove music'}
                    </button>
                    <button
                        type="button"
                        className="btn-secondary w-full"
                        disabled={isProcessing || !modelReady}
                        onClick={() => void startProcessing(true)}
                    >
                        <Play className="size-4" weight="bold" aria-hidden="true" />
                        Test 15 s preview
                    </button>
                    {isProcessing && (
                        <button type="button" className="btn-secondary w-full" onClick={cancelProcessing}>
                            Cancel
                        </button>
                    )}
                    {doneCount > 1 && !isProcessing && (
                        <button type="button" className="btn-secondary w-full" onClick={() => void downloadAllDone()}>
                            <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                            Download all ({doneCount})
                        </button>
                    )}
                    {(isProcessing || statusText || errorText) && (
                        <div className="space-y-2">
                            <Progress value={Math.min(100, Math.max(0, progress))} aria-label="Progress" />
                            <p role="status" className={errorText ? 'font-medium text-error-600' : 'text-gray-600'}>
                                {errorText ?? statusText}
                            </p>
                            {elapsedText && <p className="text-gray-600 tabular-nums">{elapsedText}</p>}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function StemsLink() {
    return (
        <p className="text-gray-600">
            Need vocals, drums and bass as separate files?{' '}
            <Link href="/tools/stem-splitter" className="link-action">
                Split the song into stems
            </Link>
        </p>
    );
}
