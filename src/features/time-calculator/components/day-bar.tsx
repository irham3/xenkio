'use client';

const DAY = 86_400;

/** A 24-hour day with the stretch in question filled in. A span past midnight comes back round on the left. */
export function DayBar({ from, length }: { from: number; length: number }) {
    const start = ((from % DAY) + DAY) % DAY;
    const covered = Math.min(length, DAY);
    const spans = [
        [start, Math.min(covered, DAY - start)],
        [0, Math.max(start + covered - DAY, 0)],
    ];

    return (
        <figure aria-hidden="true" className="mt-8">
            <div className="theme-fixed relative h-16 border-2 border-[#0a1a2a] bg-[#fffdf6]">
                {spans.map(([at, width], index) => (
                    <span
                        key={index}
                        className="absolute inset-y-0 bg-[#ffd84d]"
                        style={{ left: `${(at / DAY) * 100}%`, width: `${(width / DAY) * 100}%` }}
                    />
                ))}
                {Array.from({ length: 23 }, (_, i) => i + 1).map((hour) => (
                    <span
                        key={hour}
                        className={`absolute bottom-0 w-px bg-[#0a1a2a] ${hour % 6 === 0 ? 'h-6' : 'h-2'}`}
                        style={{ left: `${(hour / 24) * 100}%` }}
                    />
                ))}
            </div>
            <div className="mt-1 flex justify-between text-ink tabular-nums">
                {['00:00', '06:00', '12:00', '18:00', '24:00'].map((time) => (
                    <span key={time}>{time}</span>
                ))}
            </div>
        </figure>
    );
}
