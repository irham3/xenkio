"use client";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface VoiceSelectorProps {
    voices: SpeechSynthesisVoice[];
    selectedVoice: SpeechSynthesisVoice | null;
    onChange: (voice: SpeechSynthesisVoice | null) => void;
    language: string;
    disabled?: boolean;
}

export function VoiceSelector({
    voices,
    selectedVoice,
    onChange,
    language,
    disabled,
}: VoiceSelectorProps) {
    const filteredVoices = voices.filter((v) => v.lang.startsWith(language.split('-')[0]));
    const displayVoices = filteredVoices.length > 0 ? filteredVoices : voices;

    if (displayVoices.length === 0) {
        return (
            <div className="w-full">
                <label className="mb-1.5 block text-sm font-medium text-ink">
                    Voice
                </label>
                <p className="text-sm text-gray-600">
                    No voices available, so the browser default is used
                </p>
            </div>
        );
    }

    return (
        <div className="w-full">
            <label id="tts-voice-label" className="mb-1.5 block text-sm font-medium text-ink">
                Voice
            </label>
            <Select
                value={selectedVoice?.voiceURI ?? ""}
                onValueChange={(uri) => {
                    const voice = voices.find((v) => v.voiceURI === uri) ?? null;
                    onChange(voice);
                }}
                disabled={disabled}
            >
                <SelectTrigger className="h-11 rounded-xl border-gray-300 bg-white text-ink" aria-labelledby="tts-voice-label">
                    <SelectValue placeholder="Default voice" />
                </SelectTrigger>
                <SelectContent className="z-[100] max-h-[300px] min-w-[200px] border bg-white text-ink shadow-medium">
                    {displayVoices.map((voice) => (
                        <SelectItem key={voice.voiceURI} value={voice.voiceURI}>
                            {voice.name}
                            {voice.default && " (Default)"}
                            {!voice.localService && " (needs internet)"}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
