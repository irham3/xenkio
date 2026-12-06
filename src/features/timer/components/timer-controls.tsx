import { Play, Pause, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import type { TimerStatus } from '../types';

interface TimerControlsProps {
    status: TimerStatus;
    canStart: boolean;
    canPause: boolean;
    onStart: () => void;
    onPause: () => void;
    onReset: () => void;
}

export function TimerControls({ status, canStart, canPause, onStart, onPause, onReset }: TimerControlsProps) {
    return (
        <div className="flex items-center justify-center gap-4 mt-8">
            {status === 'running' ? (
                canPause && (
                    <button
                        type="button"
                        onClick={onPause}
                        className="btn-primary px-8 py-4 transition-transform active:scale-95"
                    >
                        <Pause className="w-5 h-5 fill-current" weight="duotone" />
                        Pause
                    </button>
                )
            ) : (
                <button
                    type="button"
                    onClick={onStart}
                    disabled={!canStart}
                    className="btn-primary px-8 py-4 transition-transform active:scale-95"
                >
                    <Play className="w-5 h-5 fill-current" weight="duotone" />
                    {status === 'paused' ? 'Resume' : 'Start'}
                </button>
            )}

            <button
                type="button"
                onClick={onReset}
                className="flex items-center justify-center w-14 h-14 rounded-full border border-gray-300 bg-surface text-gray-600 hover:bg-washi-deep hover:text-ink transition-colors"
                title="Reset timer (R)"
                aria-label="Reset timer"
            >
                <ArrowCounterClockwise className="w-6 h-6" weight="duotone" />
            </button>
        </div>
    );
}
