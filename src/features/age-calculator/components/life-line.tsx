'use client';

import { formatDate } from '../lib/age-utils';

interface LifeLineProps {
    born: Date;
    asOf: Date;
    nextBirthday: Date;
    turningAge: number;
}

/** Every year lived so far as a tick, with the part up to the chosen day filled in. */
export function LifeLine({ born, asOf, nextBirthday, turningAge }: LifeLineProps) {
    const span = nextBirthday.getTime() - born.getTime() || 1;
    const reached = Math.min(Math.max((asOf.getTime() - born.getTime()) / span, 0), 1) * 100;
    const ticks = Array.from({ length: turningAge + 1 }, (_, year) => year);

    return (
        <figure className="mt-8">
            <div aria-hidden="true" className="relative h-14">
                <span className="absolute inset-x-0 top-6 h-2 bg-gray-200" />
                <span className="absolute top-6 left-0 h-2 bg-primary" style={{ width: `${reached}%` }} />
                {ticks.map((year) => (
                    <span
                        key={year}
                        className={`absolute top-8 w-px bg-gray-600 ${year % 10 === 0 ? 'h-4' : 'h-2'}`}
                        style={{ left: `${(year / turningAge) * 100}%` }}
                    />
                ))}
                <span
                    className="absolute top-3 size-8 -translate-x-1/2 rounded-full border-4 border-ink bg-[#ffd84d]"
                    style={{ left: `${reached}%` }}
                />
            </div>
            <figcaption className="flex justify-between gap-4 text-ink">
                <span>
                    Born <strong className="font-semibold">{formatDate(born)}</strong>
                </span>
                <span className="text-right">
                    Turns {turningAge} on <strong className="font-semibold">{formatDate(nextBirthday)}</strong>
                </span>
            </figcaption>
        </figure>
    );
}
