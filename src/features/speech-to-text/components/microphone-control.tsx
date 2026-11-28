"use client";

import { Microphone, MicrophoneSlash } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MicrophoneControlProps {
    isListening: boolean;
    onToggle: () => void;
    isSupported: boolean;
}

export function MicrophoneControl({
    isListening,
    onToggle,
    isSupported,
}: MicrophoneControlProps) {
    if (!isSupported) {
        return (
            <div className="rounded-xl border border-error-500/40 bg-error-50 p-5 text-center text-error-600">
                <p className="font-medium">Browser not supported</p>
                <p className="text-sm mt-1">
                    Speech recognition needs Chrome, Edge or Safari
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center gap-5 py-4">
            <Button
                size="lg"
                onClick={onToggle}
                aria-label={isListening ? "Stop dictation" : "Start dictation"}
                className={cn(
                    "h-24 w-24 px-0",
                    isListening && "bg-error-600 ring-8 ring-error-500/20 hover:bg-error-600/90"
                )}
            >
                {isListening ? (
                    <MicrophoneSlash className="h-10 w-10" />
                ) : (
                    <Microphone className="h-10 w-10" />
                )}
            </Button>

            <p role="status" className="text-lg font-semibold text-ink">
                {isListening ? "Listening..." : "Tap to speak"}
            </p>
        </div>
    );
}
