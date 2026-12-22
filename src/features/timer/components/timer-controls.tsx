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
        <div className="flex flex-wrap items-center justify-center gap-4">
            {status === 'running' ? (
                canPause && (
                    <button type="button" onClick={onPause} className="btn-primary min-w-36">
                        Pause
                    </button>
                )
            ) : (
                <button type="button" onClick={onStart} disabled={!canStart} className="btn-primary min-w-36">
                    {status === 'paused' ? 'Resume' : 'Start'}
                </button>
            )}
            <button type="button" onClick={onReset} className="btn-secondary" title="Reset timer (R)">
                Reset timer
            </button>
        </div>
    );
}
