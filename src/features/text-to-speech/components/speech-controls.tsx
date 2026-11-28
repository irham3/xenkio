"use client";

import { Play, Pause, Square } from '@phosphor-icons/react/dist/ssr';
import { Button } from "@/components/ui/button";

interface SpeechControlsProps {
    isSpeaking: boolean;
    isPaused: boolean;
    isSupported: boolean;
    hasText: boolean;
    onPlay: () => void;
    onPause: () => void;
    onResume: () => void;
    onStop: () => void;
}

export function SpeechControls({
    isSpeaking,
    isPaused,
    isSupported,
    hasText,
    onPlay,
    onPause,
    onResume,
    onStop,
}: SpeechControlsProps) {
    if (!isSupported) {
        return (
            <div className="rounded-xl border border-error-500/40 bg-error-50 p-5 text-center text-error-600">
                <p className="font-medium">Browser not supported</p>
                <p className="text-sm mt-1">
                    Try Chrome, Edge or Safari
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:flex-wrap">
            <Button
                size="lg"
                onClick={() => {
                    if (isSpeaking && !isPaused) {
                        onPause();
                    } else if (isPaused) {
                        onResume();
                    } else {
                        onPlay();
                    }
                }}
                disabled={!hasText && !isSpeaking}
                className="w-full gap-2 font-semibold sm:w-auto"
            >
                {isSpeaking && !isPaused ? (
                    <>
                        <Pause className="h-5 w-5"  weight="duotone"/>
                        Pause speech
                    </>
                ) : isPaused ? (
                    <>
                        <Play className="h-5 w-5"  weight="duotone"/>
                        Resume speech
                    </>
                ) : (
                    <>
                        <Play className="h-5 w-5"  weight="duotone"/>
                        Play speech
                    </>
                )}
            </Button>

            {isSpeaking && (
                <Button
                    variant="outline"
                    size="lg"
                    onClick={onStop}
                    className="w-full gap-2 sm:w-auto"
                >
                    <Square className="h-5 w-5"  weight="duotone"/>
                    Stop
                </Button>
            )}

            <div className="min-w-0 text-center sm:ml-auto sm:text-right">
                <p role="status" className="font-semibold text-ink">
                    {isSpeaking && !isPaused
                        ? "Speaking..."
                        : isPaused
                          ? "Paused"
                          : "Ready to speak"}
                </p>
            </div>
        </div>
    );
}
