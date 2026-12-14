'use client';

import { DriveLinkImport } from '@/components/shared';
import { useRef, useState } from 'react';
import { Microphone, Stop, UploadSimple, CircleNotch } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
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
    const fileInputRef = useRef<HTMLInputElement>(null);
    // Files that arrived before the model did, such as one handed over from the homepage.
    const [waiting, setWaiting] = useState<File[]>([]);
    const busy = (phase !== 'idle' && phase !== 'recording') || queue !== null;

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-2">
                {phase === 'recording' ? (
                    <Button onClick={onStopRecording} className="bg-danger hover:bg-danger/90">
                        <Stop className="h-4 w-4 mr-2" weight="bold" />
                        Stop and transcribe
                    </Button>
                ) : (
                    <Button onClick={onStartRecording} disabled={busy || !modelSaved}>
                        <Microphone className="h-4 w-4 mr-2" weight="bold" />
                        Record from microphone
                    </Button>
                )}
                <Button
                    variant="outline"
                    className="h-auto min-h-11 whitespace-normal py-2"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={busy || !modelSaved || phase === 'recording'}
                >
                    <UploadSimple className="h-4 w-4 mr-2" weight="bold" />
                    Transcribe audio or video files
                </Button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,video/*"
                    multiple
                    className="hidden"
                    aria-label="Audio or video files to transcribe"
                    onChange={(e) => {
                        const files = Array.from(e.target.files ?? []);
                        if (files.length > 0) {
                            if (modelSaved) onFiles(files);
                            else setWaiting(files);
                        }
                        e.target.value = '';
                    }}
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
                {!modelSaved && (
                    <p className="text-sm text-gray-600">Download the chosen model above to record or add files.</p>
                )}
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
                    <p className="flex items-center gap-2">
                        {phase !== 'recording' && <CircleNotch className="h-4 w-4 animate-spin" weight="bold" />}
                        {PHASE_LABEL[phase]}
                    </p>
                    {phase === 'loading-model' && <Progress value={progress} aria-label="Model loading progress" />}
                    {phase === 'transcribing' && (
                        <Progress value={transcribeProgress} aria-label="Transcription progress" />
                    )}
                </div>
            )}

            {isPreloading && phase === 'idle' && (
                <div role="status" className="space-y-2 text-sm text-gray-600">
                    <p className="flex items-center gap-2">
                        <CircleNotch className="h-4 w-4 animate-spin" weight="bold" />
                        Starting the speech model…
                    </p>
                    <Progress value={progress} aria-label="Model loading progress" />
                </div>
            )}

            {device && (
                <p className="text-xs text-gray-600">
                    Running Whisper on {device === 'webgpu' ? 'GPU' : 'CPU'}. Model saved, works offline.
                </p>
            )}
        </div>
    );
}
