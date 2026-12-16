'use client';

import {
    CheckCircle,
    DownloadSimple,
    FilmStrip,
    MusicNote,
    Play,
    Scissors,
    Sparkle,
    Trash,
    UploadSimple,
    X,
} from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useCallback } from 'react';
import { DownloadRows } from '@/components/tools/download-rows';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { ACCEPTED_MEDIA_TYPES, MODEL_LIST, MODEL_SPECS, musicDownloadId } from '../constants';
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
        clearQueue,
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

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        disabled: isProcessing,
        multiple: true,
        noClick: queue.length > 0,
    });

    const selectedModel = MODEL_SPECS[modelId];
    const doneCount = queue.filter((item) => item.status === 'done' && item.result !== null).length;

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6">
            {/* Upload / Dropzone */}
            <div
                {...getRootProps()}
                onClick={queue.length === 0 ? open : undefined}
                className={cn(
                    'dropzone p-8 sm:p-10 transition',
                    queue.length === 0 && 'cursor-pointer',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps({ accept: ACCEPTED_MEDIA_TYPES })} />
                {queue.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                        <UploadSimple weight="bold" className="size-8 text-primary" />
                        <div className="space-y-1">
                            <p className="text-lg font-semibold text-ink">
                                {isDragActive ? 'Drop audio or video files here' : 'Select audio or video files'}
                            </p>
                            <p className="text-sm text-gray-600">
                                MP3, WAV, M4A, OGG, FLAC, MP4, MOV, MKV, WebM · Batch supported
                            </p>
                        </div>
                        <Button type="button" size="lg" className="mt-2 pointer-events-none">
                            Choose Files
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-ink">
                                File queue ({queue.length} {queue.length === 1 ? 'file' : 'files'})
                            </span>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={open}
                                    disabled={isProcessing}
                                >
                                    + Add files
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={clearQueue}
                                    disabled={isProcessing}
                                >
                                    <Trash className="mr-1 size-4" />
                                    Clear
                                </Button>
                            </div>
                        </div>

                        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                            {queue.map((item, idx) => {
                                const isVid = isVideoFile(item.file);
                                const sizeMb = (item.file.size / (1024 * 1024)).toFixed(1);
                                const isSelected = idx === activeIndex;
                                return (
                                    <li
                                        key={item.id}
                                        onClick={() => selectItem(idx)}
                                        className={cn(
                                            'flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm transition hover:bg-gray-50',
                                            isSelected && 'bg-primary-50/50',
                                        )}
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            {isVid ? (
                                                <FilmStrip className="size-5 shrink-0 text-primary" weight="duotone" />
                                            ) : (
                                                <MusicNote className="size-5 shrink-0 text-primary" weight="duotone" />
                                            )}
                                            <div className="min-w-0">
                                                <p className="truncate font-medium text-ink">{item.file.name}</p>
                                                <p className="text-xs text-gray-500">
                                                    {isVid ? 'Video' : 'Audio'} · {sizeMb} MB
                                                    {item.durationSec !== null
                                                        ? ` · ${formatMediaDuration(item.durationSec)}`
                                                        : ''}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <span
                                                className={cn(
                                                    'rounded-full px-2.5 py-0.5 text-xs font-medium',
                                                    item.status === 'done' && 'bg-emerald-50 text-emerald-700',
                                                    item.status === 'processing' && 'bg-primary-50 text-primary-700',
                                                    item.status === 'error' && 'bg-red-50 text-red-700',
                                                    item.status === 'idle' && 'bg-gray-100 text-gray-600',
                                                )}
                                            >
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
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        removeItem(idx);
                                                    }}
                                                    className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                                                >
                                                    <X className="size-4" />
                                                </button>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}
            </div>

            <p className="text-center text-sm text-gray-600">
                Need vocals, drums and bass as separate files?{' '}
                <Link href="/tools/stem-splitter" className="font-semibold text-brand underline">
                    Split the song into stems
                </Link>
            </p>

            {/* Settings Panel */}
            <div className="panel space-y-5 p-5 sm:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="music-remover-model">AI Separation Model</Label>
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
                        <p className="text-xs text-gray-500">{selectedModel.description}</p>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="music-remover-backend">Compute Backend</Label>
                        <Select
                            value={selectedModel.requiresWebGpu ? 'webgpu' : backend}
                            onValueChange={(value) => setBackend(value as BackendMode)}
                            disabled={isProcessing || selectedModel.requiresWebGpu}
                        >
                            <SelectTrigger id="music-remover-backend">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="wasm">WebAssembly (CPU · Most Compatible)</SelectItem>
                                <SelectItem value="webgpu">WebGPU (GPU · Faster if supported)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DownloadRows
                    ids={[...MODEL_LIST.map((spec) => musicDownloadId(spec.id)), 'ffmpeg']}
                    compact
                    className="border-t border-dashed border-gray-200 pt-4"
                />

                {/* Trim Controls */}
                {activeItem && (
                    <div className="space-y-3 border-t border-gray-100 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
                                <Scissors className="size-4 text-primary" />
                                Optional Trim Range
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isProcessing}
                                    onClick={() => {
                                        setTrimStart('');
                                        setTrimEnd('');
                                    }}
                                >
                                    Full file
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isProcessing}
                                    onClick={() => {
                                        setTrimStart('00:00');
                                        setTrimEnd('00:15');
                                    }}
                                >
                                    First 15s
                                </Button>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label htmlFor="trim-start" className="text-xs text-gray-600">
                                    Start (MM:SS or seconds)
                                </Label>
                                <input
                                    id="trim-start"
                                    type="text"
                                    value={trimStart}
                                    onChange={(e) => setTrimStart(e.target.value)}
                                    disabled={isProcessing}
                                    placeholder="00:00"
                                    className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-ink outline-none focus:border-primary"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="trim-end" className="text-xs text-gray-600">
                                    End (blank = end of file)
                                </Label>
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
                                    className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-ink outline-none focus:border-primary"
                                />
                            </div>
                        </div>

                        {!trimValidation.valid && (
                            <p className="text-xs font-medium text-red-600">{trimValidation.error}</p>
                        )}
                    </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button
                        type="button"
                        size="lg"
                        disabled={queue.length === 0 || isProcessing || !trimValidation.valid || !modelReady}
                        onClick={() => void startProcessing(false)}
                    >
                        <Sparkle className="mr-2 size-4" weight="bold" />
                        {isProcessing
                            ? 'Processing...'
                            : queue.length > 1
                              ? `Remove Music (${queue.length} files)`
                              : 'Remove Music'}
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        disabled={queue.length === 0 || isProcessing || !modelReady}
                        onClick={() => void startProcessing(true)}
                    >
                        <Play className="mr-2 size-4" weight="bold" />
                        Test 15s Preview
                    </Button>

                    {isProcessing && (
                        <Button type="button" variant="destructive" size="lg" onClick={cancelProcessing}>
                            Cancel
                        </Button>
                    )}

                    {doneCount > 1 && !isProcessing && (
                        <Button type="button" variant="secondary" size="lg" onClick={() => void downloadAllDone()}>
                            <DownloadSimple className="mr-2 size-4" weight="bold" />
                            Download All ({doneCount})
                        </Button>
                    )}
                </div>
                {!modelReady && (
                    <p className="text-sm text-gray-600">Download the {selectedModel.label} model above first.</p>
                )}

                {/* Progress Bar */}
                {(isProcessing || statusText || errorText) && (
                    <div className="space-y-2 border-t border-gray-100 pt-4">
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                            <div
                                className={cn(
                                    'h-full rounded-full transition-all duration-300',
                                    errorText ? 'bg-red-500' : 'bg-primary',
                                )}
                                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                            />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className={cn(errorText ? 'font-medium text-red-600' : 'text-gray-600')}>
                                {errorText ?? statusText}
                            </span>
                            {elapsedText && <span className="font-mono text-gray-500">{elapsedText}</span>}
                        </div>
                    </div>
                )}
            </div>

            {/* Result & Unified A/B Player */}
            {activeResult && (
                <div className="panel space-y-5 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="size-5 text-emerald-600" weight="fill" />
                            <h2 className="text-lg font-semibold text-ink">
                                {activeResult.isQuickPreview15 ? '15s Preview Ready' : 'Music Removed'}
                            </h2>
                        </div>
                        {activeResult.isQuickPreview15 && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isProcessing}
                                onClick={() => {
                                    setTrimStart('');
                                    setTrimEnd('');
                                    void startProcessing(false);
                                }}
                            >
                                Process Full File
                            </Button>
                        )}
                    </div>

                    <AbPreviewPlayer
                        result={activeResult}
                        abMode={abMode}
                        onAbModeChange={setAbMode}
                        strength={strength}
                        onStrengthChange={setStrength}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                        <div className="flex items-center gap-2">
                            <Label htmlFor="export-format" className="text-xs text-gray-600">
                                Format
                            </Label>
                            <Select
                                value={activeResult.isVideo ? exportFormat : 'wav'}
                                onValueChange={(v) => setExportFormat(v as ExportFormat)}
                                disabled={!activeResult.isVideo || isExporting}
                            >
                                <SelectTrigger id="export-format" className="h-9 w-48">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {activeResult.isVideo && (
                                        <SelectItem value="mp4">MP4 Video (Clean Audio)</SelectItem>
                                    )}
                                    <SelectItem value="wav">WAV Audio (Lossless)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <Button
                            type="button"
                            size="lg"
                            disabled={isExporting}
                            onClick={() =>
                                void downloadResult(activeResult, activeResult.isVideo ? exportFormat : 'wav')
                            }
                        >
                            <DownloadSimple className="mr-2 size-4" weight="bold" />
                            {isExporting ? 'Exporting...' : 'Download Result'}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
