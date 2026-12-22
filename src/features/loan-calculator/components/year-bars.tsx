'use client';

import { useState } from 'react';
import type { schedule } from '../lib/loan';

interface YearBarsProps {
    rows: ReturnType<typeof schedule>;
    format: (value: number) => string;
}

/** How each year's payments divide between interest and the loan itself. */
export function YearBars({ rows, format }: YearBarsProps) {
    const [chosen, setChosen] = useState(0);
    const years = Array.from({ length: Math.ceil(rows.length / 12) }, (_, index) => {
        const months = rows.slice(index * 12, index * 12 + 12);
        return {
            interest: months.reduce((sum, row) => sum + row.interest, 0),
            principal: months.reduce((sum, row) => sum + row.principal, 0),
        };
    });
    const current = Math.min(chosen, years.length - 1);
    const { interest, principal } = years[current];

    return (
        <figure className="mt-6">
            <div className="flex h-40 gap-[1%]">
                {years.map((year, index) => (
                    <button
                        key={index}
                        type="button"
                        aria-label={`Year ${index + 1}`}
                        aria-pressed={index === current}
                        onClick={() => setChosen(index)}
                        onPointerEnter={() => setChosen(index)}
                        className="flex min-w-0 flex-1 flex-col opacity-55 transition-opacity aria-pressed:opacity-100"
                    >
                        <span
                            className="block bg-[#f2b32c]"
                            style={{ height: `${(year.interest / (year.interest + year.principal)) * 100}%` }}
                        />
                        <span className="block flex-1 bg-[#0272ad]" />
                    </button>
                ))}
            </div>
            <figcaption aria-live="polite" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink">
                Year {current + 1}
                <span className="inline-flex items-center gap-1.5">
                    <i className="size-3.5 bg-[#f2b32c]" />
                    {format(interest)} interest
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <i className="size-3.5 bg-[#0272ad]" />
                    {format(principal)} off the loan
                </span>
            </figcaption>
        </figure>
    );
}
