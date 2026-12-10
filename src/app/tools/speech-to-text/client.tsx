'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { DownloadRows } from '@/components/tools/download-rows';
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
    const [doc, setDoc] = useState<{ transcript: string; chunks: TranscriptChunk[] }>({ transcript: '', chunks: [] });
    // Null on the server and until hydration, so the hook never starts the wrong model first.
    const model = useSyncExternalStore(subscribeToModel, readModel, () => null);

    const appendResult = useCallback((result: { text: string; chunks: TranscriptChunk[] }, label: string | null) => {
        const text = label ? `${label}\n${result.text}` : result.text;
        setDoc((current) => ({
            transcript: current.transcript ? `${current.transcript}\n\n${text}` : text,
            // Subtitles only make sense for a single recording or file.
            chunks: current.transcript || label ? [] : result.chunks,
        }));
    }, []);

    const chooseModel = (next: WhisperModelId) => {
        localStorage.setItem(WHISPER_MODEL_STORAGE_KEY, next);
        modelListeners.forEach((listener) => listener());
    };

    const whisper = useWhisper(language, model, appendResult);
    const busy = whisper.phase !== 'idle' || whisper.queue !== null;

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
                <div className="space-y-6">
                    <div className="panel divide-y divide-gray-200">
                        <div className="space-y-4 p-5">
                            <p className="text-sm text-gray-600">
                                Whisper runs in this tab. Download a model once and it works offline
                            </p>
                            <LanguageSelector value={language} onChange={setLanguage} disabled={busy} />
                            <ModelSelector value={model} onChange={chooseModel} disabled={busy} />
                            <DownloadRows ids={['whisper-fast', 'whisper-accurate']} compact />
                        </div>

                        <div className="p-5">
                            <WhisperPanel
                                phase={whisper.phase}
                                queue={whisper.queue}
                                progress={whisper.progress}
                                transcribeProgress={whisper.transcribeProgress}
                                device={whisper.device}
                                isPreloading={whisper.isPreloading}
                                modelSaved={whisper.modelSaved}
                                onStartRecording={whisper.startRecording}
                                onStopRecording={whisper.stopRecording}
                                onFiles={whisper.transcribeFiles}
                                onStopQueue={whisper.stopQueue}
                            />
                        </div>
                    </div>
                </div>

                <div className="min-w-0">
                    <TranscriptEditor
                        transcript={doc.transcript}
                        onChange={(transcript) => setDoc((current) => ({ ...current, transcript }))}
                        onClear={() => setDoc({ transcript: '', chunks: [] })}
                        chunks={doc.chunks}
                    />
                </div>
            </div>
        </div>
    );
}
