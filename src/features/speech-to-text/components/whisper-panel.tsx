'use client';

import { DriveLinkImport } from '@/components/shared';
import { useRef } from 'react';
import { Microphone, Stop, UploadSimple, CircleNotch } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { WhisperPhase } from '../hooks/use-whisper';

interface WhisperPanelProps {
    phase: WhisperPhase;
    progress: number;
    transcribeProgress: number;
    device: 'webgpu' | 'wasm' | null;
    isPreloading: boolean;
    onStartRecording: () => void;
    onStopRecording: () => void;
    onFile: (file: File) => void;
}

const PHASE_LABEL: Record<WhisperPhase, string> = {
    idle: '',
    'loading-model': 'Downloading the Whisper model (once)…',
    recording: 'Recording…',
    decoding: 'Reading audio…',
    transcribing: 'Transcribing on your device…',
};

export function WhisperPanel({
    phase,
    progress,
    transcribeProgress,
    device,
    isPreloading,
    onStartRecording,
    onStopRecording,
    onFile,
}: WhisperPanelProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const busy = phase !== 'idle' && phase !== 'recording';

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-2">
                {phase === 'recording' ? (
                    <Button onClick={onStopRecording} className="bg-danger hover:bg-danger/90">
                        <Stop className="h-4 w-4 mr-2" weight="duotone" />
                        Stop and transcribe
                    </Button>
                ) : (
                    <Button onClick={onStartRecording} disabled={busy}>
                        <Microphone className="h-4 w-4 mr-2" weight="duotone" />
                        Record from microphone
                    </Button>
                )}
                <Button
                    variant="outline"
                    className="h-auto min-h-11 whitespace-normal py-2"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={busy || phase === 'recording'}
                >
                    <UploadSimple className="h-4 w-4 mr-2" weight="duotone" />
                    Transcribe audio or video file
                </Button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,video/*"
                    className="hidden"
                    aria-label="Audio or video file to transcribe"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onFile(file);
                        e.target.value = '';
                    }}
                />
                <DriveLinkImport onFile={onFile} disabled={busy || phase === 'recording'} />
            </div>

            {phase !== 'idle' && (
                <div role="status" className="space-y-2 text-sm text-gray-600">
                    <p className="flex items-center gap-2">
                        {phase !== 'recording' && <CircleNotch className="h-4 w-4 animate-spin" weight="duotone" />}
                        {PHASE_LABEL[phase]}
                    </p>
                    {phase === 'loading-model' && <Progress value={progress} aria-label="Model download progress" />}
                    {phase === 'transcribing' && (
                        <Progress value={transcribeProgress} aria-label="Transcription progress" />
                    )}
                </div>
            )}

            {isPreloading && phase === 'idle' && (
                <div role="status" className="space-y-2 text-sm text-gray-600">
                    <p className="flex items-center gap-2">
                        <CircleNotch className="h-4 w-4 animate-spin" weight="duotone" />
                        Downloading the speech model so this tool works offline…
                    </p>
                    <Progress value={progress} aria-label="Model download progress" />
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
