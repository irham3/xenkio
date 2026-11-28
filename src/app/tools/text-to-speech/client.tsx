"use client";

import { useState } from "react";
import { useTextToSpeech } from "@/features/text-to-speech/hooks/use-text-to-speech";
import { SpeechControls } from "@/features/text-to-speech/components/speech-controls";
import { TextInput } from "@/features/text-to-speech/components/text-input";
import { LanguageSelector } from "@/features/text-to-speech/components/language-selector";
import { VoiceSelector } from "@/features/text-to-speech/components/voice-selector";
import { SpeechSettings } from "@/features/text-to-speech/components/speech-settings";
import { DEFAULT_LANGUAGE, DEFAULT_RATE, DEFAULT_PITCH } from "@/features/text-to-speech/constants";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { WarningCircle } from '@phosphor-icons/react/dist/ssr';

export default function TextToSpeechClient() {
    const [text, setText] = useState("");
    const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
    const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
    const [rate, setRate] = useState(DEFAULT_RATE);
    const [pitch, setPitch] = useState(DEFAULT_PITCH);

    const {
        isSpeaking,
        isPaused,
        isSupported,
        error,
        voices,
        speak,
        pause,
        resume,
        stop,
    } = useTextToSpeech({ lang: language, rate, pitch, voice: selectedVoice });

    const handleLanguageChange = (lang: string) => {
        setLanguage(lang);
        setSelectedVoice(null);
        if (isSpeaking) stop();
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            {error && (
                <Alert variant="destructive" className="mb-6">
                    <WarningCircle className="h-4 w-4"  weight="duotone"/>
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="flex min-w-0 flex-col gap-6">
                    <TextInput
                        value={text}
                        onChange={setText}
                        disabled={isSpeaking && !isPaused}
                    />

                    <div className="panel p-5">
                        <SpeechControls
                            isSpeaking={isSpeaking}
                            isPaused={isPaused}
                            isSupported={isSupported}
                            hasText={text.trim().length > 0}
                            onPlay={() => speak(text)}
                            onPause={pause}
                            onResume={resume}
                            onStop={stop}
                        />
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="panel divide-y divide-gray-200">
                        <div className="space-y-5 p-5">
                            <LanguageSelector
                                value={language}
                                onChange={handleLanguageChange}
                                disabled={isSpeaking}
                            />
                            <VoiceSelector
                                voices={voices}
                                selectedVoice={selectedVoice}
                                onChange={setSelectedVoice}
                                language={language}
                                disabled={isSpeaking}
                            />
                        </div>

                        <div className="p-5">
                            <SpeechSettings
                                rate={rate}
                                pitch={pitch}
                                onRateChange={setRate}
                                onPitchChange={setPitch}
                                disabled={isSpeaking && !isPaused}
                            />
                        </div>
                    </div>

                    <div className="px-1 text-sm text-gray-600">
                        <h2 className="mb-2 font-semibold text-ink">Tips</h2>
                        <ul className="list-disc space-y-1 pl-4">
                            <li>Adjust speed and pitch before playing</li>
                            <li>Try different voices for the selected language</li>
                            <li>Use punctuation for natural pauses</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
