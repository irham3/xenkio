'use client';

import { DriveLinkImport } from '@/components/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { AddFiles } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { Microphone, Stop } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { TranscribeQueue, WhisperPhase } from '../hooks/use-whisper';

interface WhisperPanelProps {
    phase: WhisperPhase;
    queue: TranscribeQueue | null;
    progress: number;
    transcribeProgress: number;
    device: 'webgpu' | 'wasm' | null;
    isPreloading: boolean;
    /** Recording and files wait until the chosen model is downloaded. */
    modelSaved: boolean;
    onStartRecording: () => void;
    onStopRecording: () => void;
    onFiles: (files: File[]) => void;
    onStopQueue: () => void;
}

const PHASE_LABEL: Record<WhisperPhase, string> = {
    idle: '',
    'loading-model': 'Starting the Whisper model…',
    recording: 'Recording…',
    decoding: 'Reading audio…',
    transcribing: 'Transcribing on your device…',
};

export function WhisperPanel({
    phase,
    queue,
    progress,
    transcribeProgress,
    device,
    isPreloading,
    modelSaved,
    onStartRecording,
    onStopRecording,
    onFiles,
    onStopQueue,
}: WhisperPanelProps) {
    // Files that arrived before the model did, such as one handed over from the homepage.
    const [waiting, setWaiting] = useState<File[]>([]);
    const busy = (phase !== 'idle' && phase !== 'recording') || queue !== null;
    const dropzone = useDropzone({
        onDrop: (files) => {
            if (files.length === 0) return;
            if (modelSaved) onFiles(files);
            else setWaiting(files);
        },
        accept: { 'audio/*': [], 'video/*': [] },
        multiple: true,
        disabled: busy || !modelSaved || phase === 'recording',
        onDropRejected: () => toast.error('Please choose audio or video files.'),
    });

    return (
        <div className="space-y-4">
            <div className="flex flex-col items-start gap-3">
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onClick={phase === 'recording' ? onStopRecording : onStartRecording}
                        disabled={phase !== 'recording' && (busy || !modelSaved)}
                        aria-label={phase === 'recording' ? 'Stop and transcribe' : 'Record from microphone'}
                        className={cn(
                            'flex size-20 shrink-0 cursor-pointer items-center justify-center rounded-full text-white disabled:cursor-not-allowed disabled:opacity-40',
                            phase === 'recording' ? 'bg-danger' : 'bg-solid',
                        )}
                    >
                        {phase === 'recording' ? (
                            <Stop className="size-8" weight="fill" aria-hidden="true" />
                        ) : (
                            <Microphone className="size-8" weight="fill" aria-hidden="true" />
                        )}
                    </button>
                    <p className="text-lg font-semibold text-ink">
                        {phase === 'recording'
                            ? 'Stop and transcribe'
                            : modelSaved
                              ? 'Record from microphone'
                              : 'Download the model to start'}
                    </p>
                </div>
                <AddFiles
                    dropzone={dropzone}
                    label="Transcribe audio or video files"
                    disabled={busy || !modelSaved || phase === 'recording'}
                />
                {waiting.length > 0 && (
                    <Button
                        className="h-auto min-h-11 whitespace-normal break-all py-2"
                        disabled={busy || !modelSaved}
                        onClick={() => {
                            onFiles(waiting);
                            setWaiting([]);
                        }}
                    >
                        Transcribe {waiting[0].name}
                    </Button>
                )}
                <DriveLinkImport
                    onFile={(file) => onFiles([file])}
                    disabled={busy || !modelSaved || phase === 'recording'}
                />
            </div>

            {queue && queue.total > 1 && (
                <div role="status" className="flex items-center justify-between gap-2 text-sm text-gray-600">
                    <p className="min-w-0 truncate" title={queue.name}>
                        File {queue.position} of {queue.total}: {queue.name}
                    </p>
                    {queue.position < queue.total && (
                        <Button variant="outline" size="sm" onClick={onStopQueue}>
                            Skip the rest
                        </Button>
                    )}
                </div>
            )}

            {phase !== 'idle' && (
                <div role="status" className="space-y-2 text-sm text-gray-600">
                    <p className="flex items-center gap-2">{PHASE_LABEL[phase]}</p>
                    {phase === 'loading-model' && <Progress value={progress} aria-label="Model loading progress" />}
                    {phase === 'transcribing' && (
                        <Progress value={transcribeProgress} aria-label="Transcription progress" />
                    )}
                </div>
            )}

            {isPreloading && phase === 'idle' && (
                <div role="status" className="space-y-2 text-sm text-gray-600">
                    <p className="flex items-center gap-2">Starting the speech model…</p>
                    <Progress value={progress} aria-label="Model loading progress" />
                </div>
            )}

            {device && (
                <p className="text-gray-600">
                    Running Whisper on {device === 'webgpu' ? 'GPU' : 'CPU'}. Model saved, works offline.
                </p>
            )}
        </div>
    );
}
