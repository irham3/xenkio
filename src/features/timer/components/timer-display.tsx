import { cn } from '@/lib/utils';
import { formatClock, secondsLeft } from '../lib/countdown';
import type { TimerStatus } from '../types';

interface TimerDisplayProps {
    remainingMs: number;
    totalMs: number;
    status: TimerStatus;
    large: boolean;
}

const DAY_SECONDS = 86_400;
const RADIUS = 45;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TimerDisplay({ remainingMs, totalMs, status, large }: TimerDisplayProps) {
    const seconds = secondsLeft(remainingMs);
    const days = Math.floor(seconds / DAY_SECONDS);
    const clock = formatClock(seconds % DAY_SECONDS);
    const fraction = totalMs > 0 ? Math.min(1, remainingMs / totalMs) : 0;
    const isDone = status === 'done';
    const isPaused = status === 'paused';
    const isLong = clock.length > 5;

    return (
        <div className={cn('flex flex-col items-center justify-center', large ? 'py-4' : 'py-12')}>
            <div
                className={cn(
                    'relative',
                    large ? 'w-[min(90vw,70dvh)] h-[min(90vw,70dvh)]' : 'w-64 h-64 md:w-80 md:h-80',
                )}
            >
                {/* Progress Circle Background */}
                <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100" aria-hidden="true">
                    <circle cx="50" cy="50" r={RADIUS} className="stroke-washi-deep fill-none" strokeWidth="4" />
                    {/* Progress Circle Foreground */}
                    <circle
                        cx="50"
                        cy="50"
                        r={RADIUS}
                        className={cn(
                            'fill-none motion-safe:transition-[stroke-dashoffset] motion-safe:duration-300 motion-safe:ease-linear',
                            isDone ? 'stroke-success-500' : isPaused ? 'stroke-amber-400' : 'stroke-primary-500',
                        )}
                        strokeWidth="4"
                        strokeDasharray={CIRCUMFERENCE}
                        strokeDashoffset={(1 - fraction) * CIRCUMFERENCE}
                        strokeLinecap="round"
                    />
                </svg>

                {/* Timer Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    {days > 0 && (
                        <div className="text-lg font-semibold text-gray-500">
                            {days} {days === 1 ? 'day' : 'days'}
                        </div>
                    )}
                    <div
                        role="timer"
                        className={cn(
                            'font-mono font-semibold tracking-tighter tabular-nums transition-colors',
                            large
                                ? isLong
                                    ? 'text-[min(13vw,10dvh)]'
                                    : 'text-[min(21vw,16dvh)]'
                                : isLong
                                  ? 'text-4xl md:text-5xl'
                                  : 'text-6xl md:text-7xl',
                            isDone ? 'text-success-600' : isPaused ? 'text-amber-600' : 'text-ink',
                        )}
                    >
                        {clock}
                    </div>
                    {isDone && <div className="mt-2 text-success-600 font-semibold">Time&apos;s up</div>}
                </div>
            </div>
        </div>
    );
}
