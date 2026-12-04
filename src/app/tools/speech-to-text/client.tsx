"use client";

import { useCallback, useState } from "react";
import { TranscriptEditor } from "@/features/speech-to-text/components/transcript-editor";
import { LanguageSelector } from "@/features/speech-to-text/components/language-selector";
import { WhisperPanel } from "@/features/speech-to-text/components/whisper-panel";
import { useWhisper } from "@/features/speech-to-text/hooks/use-whisper";
import { DEFAULT_LANGUAGE } from "@/features/speech-to-text/constants";
import type { TranscriptChunk } from "@/features/speech-to-text/types";

export default function SpeechToTextClient() {
    const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
    const [transcript, setTranscript] = useState("");
    const [chunks, setChunks] = useState<TranscriptChunk[]>([]);

    const appendResult = useCallback((result: { text: string; chunks: TranscriptChunk[] }) => {
        setTranscript(transcript ? `${transcript}\n\n${result.text}` : result.text);
        // Subtitles only make sense for a single recording or file.
        setChunks(transcript ? [] : result.chunks);
    }, [transcript]);

    const whisper = useWhisper(language, appendResult);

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
                                disabled={whisper.phase !== "idle"}
                            />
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
                        onClear={() => { setTranscript(""); setChunks([]); }}
                        chunks={chunks}
                    />
                </div>
            </div>
        </div>
    );
}
