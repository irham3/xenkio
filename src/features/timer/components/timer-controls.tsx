import { Play, Pause, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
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
                        className="flex items-center gap-2 px-8 py-4 rounded-full bg-amber-500 hover:bg-amber-600 font-bold text-white transition-all transform active:scale-95 shadow-lg shadow-amber-200"
                    >
                        <Pause className="w-5 h-5 fill-current" weight="duotone" />
                        PAUSE
                    </button>
                )
            ) : (
                <button
                    type="button"
                    onClick={onStart}
                    disabled={!canStart}
                    className={cn(
                        "flex items-center gap-2 px-8 py-4 rounded-full font-bold text-white transition-all transform active:scale-95",
                        canStart ? "bg-primary-600 hover:bg-primary-700 shadow-primary" : "bg-gray-300 cursor-not-allowed"
                    )}
                >
                    <Play className="w-5 h-5 fill-current" weight="duotone" />
                    {status === 'paused' ? 'RESUME' : 'START'}
                </button>
            )}

            <button
                type="button"
                onClick={onReset}
                className="flex items-center justify-center w-14 h-14 rounded-full border-2 border-gray-200 text-gray-400 hover:text-primary-600 hover:border-primary-200 transition-colors"
                title="Reset timer (R)"
                aria-label="Reset timer"
            >
                <ArrowCounterClockwise className="w-6 h-6" weight="duotone" />
            </button>
        </div>
    );
}
