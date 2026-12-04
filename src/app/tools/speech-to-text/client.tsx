"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { useSpeechToText } from "@/features/speech-to-text/hooks/use-speech-to-text";
import { MicrophoneControl } from "@/features/speech-to-text/components/microphone-control";
import { TranscriptEditor } from "@/features/speech-to-text/components/transcript-editor";
import { LanguageSelector } from "@/features/speech-to-text/components/language-selector";
import { WhisperPanel } from "@/features/speech-to-text/components/whisper-panel";
import { useWhisper } from "@/features/speech-to-text/hooks/use-whisper";
import { ModelSelector } from "@/features/speech-to-text/components/model-selector";
import { DEFAULT_LANGUAGE, DEFAULT_WHISPER_MODEL, WHISPER_MODEL_STORAGE_KEY, isWhisperModelId, type WhisperModelId } from "@/features/speech-to-text/constants";
import type { TranscriptChunk } from "@/features/speech-to-text/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { WarningCircle } from '@phosphor-icons/react/dist/ssr';

const modelListeners = new Set<() => void>();
const subscribeToModel = (listener: () => void) => {
    modelListeners.add(listener);
    return () => { modelListeners.delete(listener); };
};
const readModel = (): WhisperModelId => {
    const saved = localStorage.getItem(WHISPER_MODEL_STORAGE_KEY);
    return isWhisperModelId(saved) ? saved : DEFAULT_WHISPER_MODEL;
};

type Mode = "device" | "live";

export default function SpeechToTextClient() {
    const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
    const [mode, setMode] = useState<Mode>("device");
    // Null on the server and until hydration, so the hook never downloads the wrong model first.
    const model = useSyncExternalStore(subscribeToModel, readModel, () => null);
    const [chunks, setChunks] = useState<TranscriptChunk[]>([]);

    const {
        isListening,
        transcript,
        interimTranscript,
        startListening,
        stopListening,
        resetTranscript,
        setTranscript,
        isSupported,
        error,
    } = useSpeechToText({ lang: language });

    const appendResult = useCallback((result: { text: string; chunks: TranscriptChunk[] }) => {
        setTranscript(transcript ? `${transcript}\n\n${result.text}` : result.text);
        // Subtitles only make sense for a single recording or file.
        setChunks(transcript ? [] : result.chunks);
    }, [setTranscript, transcript]);

    const chooseModel = (next: WhisperModelId) => {
        localStorage.setItem(WHISPER_MODEL_STORAGE_KEY, next);
        modelListeners.forEach((listener) => listener());
    };

    const whisper = useWhisper(language, model, appendResult);

    const toggleListening = () => {
        if (isListening) {
            stopListening();
        } else {
            startListening();
        }
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            {mode === "live" && error && (
                <Alert variant="destructive" className="mb-6">
                    <WarningCircle className="h-4 w-4"  weight="duotone"/>
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
                <div className="space-y-6">
                    <div className="panel divide-y divide-gray-200">
                        <div className="space-y-4 p-5">
                            <div role="radiogroup" aria-label="Recognition mode" className="grid grid-cols-2 gap-1 rounded-full bg-washi-deep p-1 text-sm">
                                {([["device", "On-device"], ["live", "Live dictation"]] as const).map(([value, label]) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={mode === value}
                                        disabled={isListening || whisper.phase !== "idle"}
                                        onClick={() => setMode(value)}
                                        className="min-h-11 rounded-full px-3 font-medium text-ink transition-colors aria-checked:bg-ink aria-checked:text-white disabled:opacity-50"
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <p className="text-sm text-gray-600">
                                {mode === "device"
                                    ? "Whisper runs in this tab and works offline after the first download"
                                    : "Your browser sends the audio to its speech service (Google in Chrome, Apple in Safari)"}
                            </p>
                            <LanguageSelector
                                value={language}
                                onChange={setLanguage}
                                disabled={isListening || whisper.phase !== "idle"}
                            />
                            {mode === "device" && (
                                <ModelSelector value={model} onChange={chooseModel} disabled={isListening || whisper.phase !== "idle"} />
                            )}
                        </div>

                        <div className="p-5">
                            {mode === "device" ? (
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
                            ) : (
                                <MicrophoneControl
                                    isListening={isListening}
                                    onToggle={toggleListening}
                                    isSupported={isSupported}
                                />
                            )}
                        </div>
                    </div>
                </div>

                <div className="min-w-0">
                    <TranscriptEditor
                        transcript={transcript}
                        interimTranscript={interimTranscript}
                        isListening={isListening}
                        onChange={setTranscript}
                        onClear={() => { resetTranscript(); setChunks([]); }}
                        chunks={chunks}
                    />
                </div>
            </div>
        </div>
    );
}
