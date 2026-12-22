import { cn } from '@/lib/utils';
import { formatClock, secondsLeft } from '../lib/countdown';
import type { TimerStatus } from '../types';
import { Hourglass } from './hourglass';

interface TimerDisplayProps {
    remainingMs: number;
    totalMs: number;
    status: TimerStatus;
    large: boolean;
}

const DAY_SECONDS = 86_400;

/** The time left as flip cards, one for each unit. */
export function TimerDisplay({ remainingMs, totalMs, status, large }: TimerDisplayProps) {
    const seconds = secondsLeft(remainingMs);
    const days = Math.floor(seconds / DAY_SECONDS);
    const clock = formatClock(seconds % DAY_SECONDS);
    const fraction = totalMs > 0 ? Math.min(1, remainingMs / totalMs) : 0;
    const isLong = clock.length > 5;
    const size = large
        ? isLong
            ? 'text-[min(13vw,18dvh)]'
            : 'text-[min(19vw,30dvh)]'
        : isLong
          ? 'text-[clamp(2.25rem,9vw,6rem)]'
          : 'text-[clamp(4rem,15vw,9.5rem)]';

    return (
        <div className="flex flex-col items-center gap-3">
            {days > 0 && (
                <div className="text-xl font-semibold text-ink">
                    {days} {days === 1 ? 'day' : 'days'}
                </div>
            )}
            <div role="timer" className={cn('flex items-center font-mono leading-none font-semibold', size)}>
                <span className="sr-only">{clock}</span>
                {clock.split(':').map((part, i) => (
                    <span key={i} aria-hidden="true" className="flex items-center">
                        {i > 0 && <span className="px-[0.06em] text-ink">:</span>}
                        <span
                            className={cn(
                                'theme-fixed relative border-2 border-[#0a1a2a] px-[0.1em] py-[0.14em] text-[#0a1a2a] tabular-nums shadow-[5px_5px_0_#0a1a2a] after:absolute after:inset-x-0 after:top-1/2 after:h-0.5 after:bg-[#0a1a2a]/20',
                                status === 'done' ? 'bg-[#ffe08a]' : 'bg-[#fffdf6]',
                            )}
                        >
                            {part}
                        </span>
                    </span>
                ))}
            </div>
            <div className="flex items-center gap-4">
                <Hourglass fraction={fraction} className="h-20" />
                <p className="text-xl font-semibold text-ink">
                    {status === 'done'
                        ? "Time's up"
                        : status === 'paused'
                          ? 'Paused'
                          : status === 'running'
                            ? 'Running'
                            : 'Ready'}
                </p>
            </div>
        </div>
    );
}
