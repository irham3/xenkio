'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { TranscriptEditor } from '@/features/speech-to-text/components/transcript-editor';
import { LanguageSelector } from '@/features/speech-to-text/components/language-selector';
import { ModelSelector } from '@/features/speech-to-text/components/model-selector';
import { WhisperPanel } from '@/features/speech-to-text/components/whisper-panel';
import { useWhisper } from '@/features/speech-to-text/hooks/use-whisper';
import {
    DEFAULT_LANGUAGE,
    DEFAULT_WHISPER_MODEL,
    WHISPER_MODEL_STORAGE_KEY,
    isWhisperModelId,
    type WhisperModelId,
} from '@/features/speech-to-text/constants';
import type { TranscriptChunk } from '@/features/speech-to-text/types';

const modelListeners = new Set<() => void>();
const subscribeToModel = (listener: () => void) => {
    modelListeners.add(listener);
    return () => {
        modelListeners.delete(listener);
    };
};
const readModel = (): WhisperModelId => {
    const saved = localStorage.getItem(WHISPER_MODEL_STORAGE_KEY);
    return isWhisperModelId(saved) ? saved : DEFAULT_WHISPER_MODEL;
};

export default function SpeechToTextClient() {
    const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
    const [transcript, setTranscript] = useState('');
    const [chunks, setChunks] = useState<TranscriptChunk[]>([]);
    // Null on the server and until hydration, so the hook never downloads the wrong model first.
    const model = useSyncExternalStore(subscribeToModel, readModel, () => null);

    const appendResult = useCallback(
        (result: { text: string; chunks: TranscriptChunk[] }) => {
            setTranscript(transcript ? `${transcript}\n\n${result.text}` : result.text);
            // Subtitles only make sense for a single recording or file.
            setChunks(transcript ? [] : result.chunks);
        },
        [transcript],
    );

    const chooseModel = (next: WhisperModelId) => {
        localStorage.setItem(WHISPER_MODEL_STORAGE_KEY, next);
        modelListeners.forEach((listener) => listener());
    };

    const whisper = useWhisper(language, model, appendResult);

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
                <div className="space-y-6">
                    <div className="panel divide-y divide-gray-200">
                        <div className="space-y-4 p-5">
                            <p className="text-sm text-gray-600">
                                Whisper runs in this tab and works offline after the first download
                            </p>
                            <LanguageSelector
                                value={language}
                                onChange={setLanguage}
                                disabled={whisper.phase !== 'idle'}
                            />
                            <ModelSelector value={model} onChange={chooseModel} disabled={whisper.phase !== 'idle'} />
                        </div>

                        <div className="p-5">
                            <WhisperPanel
                                phase={whisper.phase}
                                progress={whisper.progress}
                                transcribeProgress={whisper.transcribeProgress}
                                device={whisper.device}
                                isPreloading={whisper.isPreloading}
                                onStartRecording={whisper.startRecording}
                                onStopRecording={whisper.stopRecording}
                                onFile={whisper.transcribe}
                            />
                        </div>
                    </div>
                </div>

                <div className="min-w-0">
                    <TranscriptEditor
                        transcript={transcript}
                        onChange={setTranscript}
                        onClear={() => {
                            setTranscript('');
                            setChunks([]);
                        }}
                        chunks={chunks}
                    />
                </div>
            </div>
        </div>
    );
}
