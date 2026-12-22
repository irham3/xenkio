'use client';

import { Play, Pause, Square } from '@phosphor-icons/react/dist/ssr';
import { ErrorSlip } from '@/components/tools/spread';

interface SpeechControlsProps {
    isSpeaking: boolean;
    isPaused: boolean;
    isSupported: boolean;
    /** False while the chosen engine cannot play yet. */
    canPlay: boolean;
    /** Shown while audio is being made and nothing plays yet. */
    isPreparing?: boolean;
    onPlay: () => void;
    onPause: () => void;
    onResume: () => void;
    onStop: () => void;
}

export function SpeechControls({
    isSpeaking,
    isPaused,
    isSupported,
    canPlay,
    isPreparing,
    onPlay,
    onPause,
    onResume,
    onStop,
}: SpeechControlsProps) {
    if (!isSupported) {
        return <ErrorSlip>This browser has no speech voices. Try Chrome, Edge or Safari</ErrorSlip>;
    }

    const playing = isSpeaking && !isPaused;
    const Icon = playing ? Pause : Play;

    return (
        <div className="flex flex-wrap items-center gap-3">
            <button
                type="button"
                onClick={playing ? onPause : isPaused ? onResume : onPlay}
                disabled={!canPlay && !isSpeaking}
                className="btn-primary"
            >
                <Icon aria-hidden="true" className="size-5" weight="bold" />
                {playing ? 'Pause speech' : isPaused ? 'Resume speech' : 'Play speech'}
            </button>
            {isSpeaking && (
                <button type="button" onClick={onStop} className="btn-secondary">
                    <Square aria-hidden="true" className="size-5" weight="bold" />
                    Stop
                </button>
            )}
            <p role="status" className="ml-auto text-gray-600">
                {isPreparing ? 'Preparing the voice' : isPaused ? 'Paused' : isSpeaking ? 'Speaking' : 'Ready to speak'}
            </p>
        </div>
    );
}
