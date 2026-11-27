"use client";

import { useCallback, useState } from "react";
import { useSpeechToText } from "@/features/speech-to-text/hooks/use-speech-to-text";
import { MicrophoneControl } from "@/features/speech-to-text/components/microphone-control";
import { TranscriptEditor } from "@/features/speech-to-text/components/transcript-editor";
import { LanguageSelector } from "@/features/speech-to-text/components/language-selector";
import { WhisperPanel } from "@/features/speech-to-text/components/whisper-panel";
import { useWhisper } from "@/features/speech-to-text/hooks/use-whisper";
import { DEFAULT_LANGUAGE } from "@/features/speech-to-text/constants";
import type { TranscriptChunk } from "@/features/speech-to-text/types";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { WarningCircle } from '@phosphor-icons/react/dist/ssr';

type Mode = "device" | "live";

export default function SpeechToTextClient() {
    const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
    const [mode, setMode] = useState<Mode>("device");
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

    const whisper = useWhisper(language, appendResult);

    const toggleListening = () => {
        if (isListening) {
            stopListening();
        } else {
            startListening();
        }
    };

    return (
        <div className="container mx-auto py-12 px-4 max-w-4xl">
            <div className="text-center mb-12 space-y-4">
                <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">
                    Speech to Text
                </h1>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                    Turn speech, recordings and video audio into text. On-device mode never uploads your audio.
                </p>
            </div>

            {mode === "live" && error && (
                <Alert variant="destructive" className="mb-6">
                    <WarningCircle className="h-4 w-4"  weight="duotone"/>
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <div className="grid gap-8 md:grid-cols-[300px_1fr]">
                <div className="space-y-6">
                    <Card className="p-6 space-y-4">
                        <div role="radiogroup" aria-label="Recognition mode" className="grid grid-cols-2 rounded-lg border p-1 text-sm">
                            {([["device", "On-device"], ["live", "Live dictation"]] as const).map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={mode === value}
                                    disabled={isListening || whisper.phase !== "idle"}
                                    onClick={() => setMode(value)}
                                    className={mode === value
                                        ? "rounded-md bg-primary text-primary-foreground px-3 py-1.5 font-medium"
                                        : "rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground disabled:opacity-50"}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {mode === "device"
                                ? "Private: Whisper runs in this tab. Best accuracy, works offline after the first download."
                                : "Fast, real-time text, but your browser sends the audio to its own speech service (Google in Chrome, Apple in Safari)."}
                        </p>
                        <LanguageSelector
                            value={language}
                            onChange={setLanguage}
                            disabled={isListening || whisper.phase !== "idle"}
                        />
                    </Card>

                    <Card className="p-6">
                        {mode === "device" ? (
                            <WhisperPanel
                                phase={whisper.phase}
                                progress={whisper.progress}
                                device={whisper.device}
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
                    </Card>

                    <div className="bg-muted/50 p-4 rounded-lg text-sm text-muted-foreground">
                        <h4 className="font-semibold mb-2 text-foreground">Tips:</h4>
                        <ul className="list-disc pl-4 space-y-1">
                            <li>Speak clearly and at a normal pace</li>
                            <li>Ensure your microphone is connected</li>
                            <li>Use a quiet environment for best results</li>
                        </ul>
                    </div>
                </div>

                <div className="space-y-6">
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
