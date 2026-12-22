'use client';

import type { BmiCategory } from '../types';

const FROM = 10;
const TO = 45;
const BANDS: { category: BmiCategory; label: string; range: string; from: number; to: number; color: string }[] = [
    { category: 'underweight', label: 'Underweight', range: 'below 18.5', from: FROM, to: 18.5, color: '#9ed3f2' },
    { category: 'normal', label: 'Normal weight', range: '18.5 to 24.9', from: 18.5, to: 25, color: '#a8d8a0' },
    { category: 'overweight', label: 'Overweight', range: '25 to 29.9', from: 25, to: 30, color: '#ffd84d' },
    { category: 'obese', label: 'Obese', range: '30 to 39.9', from: 30, to: 40, color: '#f7a35c' },
    { category: 'severely-obese', label: 'Severely obese', range: '40 and above', from: 40, to: TO, color: '#ef7f7a' },
];

const position = (value: number) => ((Math.min(Math.max(value, FROM), TO) - FROM) / (TO - FROM)) * 100;

/** A ruler from 10 to 45 with a mark where this body mass index falls. */
export function BmiRuler({ bmi, category }: { bmi: number | null; category: BmiCategory | null }) {
    return (
        <figure className="mt-8">
            <div
                role="img"
                aria-label={bmi === null ? 'BMI scale' : `BMI ${bmi.toFixed(1)} on a scale from 10 to 45`}
                className="theme-fixed relative pt-10"
            >
                {bmi !== null && (
                    <span
                        className="absolute top-0 flex -translate-x-1/2 flex-col items-center transition-[left] motion-reduce:transition-none"
                        style={{ left: `${position(bmi)}%` }}
                    >
                        <span className="rounded-md bg-[#0a1a2a] px-2 font-semibold text-white tabular-nums">
                            {bmi.toFixed(1)}
                        </span>
                        <span className="h-6 w-[3px] bg-[#0a1a2a]" />
                    </span>
                )}
                <div className="flex h-14 border-2 border-[#0a1a2a]">
                    {BANDS.map((band) => (
                        <span
                            key={band.category}
                            style={{ width: `${position(band.to) - position(band.from)}%`, background: band.color }}
                        />
                    ))}
                </div>
                <div className="pointer-events-none absolute inset-x-0 top-10 h-3">
                    {Array.from({ length: TO - FROM - 1 }, (_, i) => FROM + 1 + i).map((value) => (
                        <span
                            key={value}
                            className={`absolute top-0 w-px bg-[#0a1a2a] ${value % 5 === 0 ? 'h-3' : 'h-1.5'}`}
                            style={{ left: `${position(value)}%` }}
                        />
                    ))}
                </div>
            </div>
            <div aria-hidden="true" className="relative h-6 text-ink tabular-nums">
                {[18.5, 25, 30, 40].map((value) => (
                    <span key={value} className="absolute -translate-x-1/2" style={{ left: `${position(value)}%` }}>
                        {value}
                    </span>
                ))}
            </div>
            <ul className="mt-4 grid gap-x-8 gap-y-1 sm:grid-cols-2">
                {BANDS.map((band) => (
                    <li
                        key={band.category}
                        aria-current={band.category === category ? 'true' : undefined}
                        className={`flex items-center gap-2 text-ink ${band.category === category ? 'font-semibold underline decoration-2 underline-offset-4' : ''}`}
                    >
                        <i className="size-3.5 shrink-0" style={{ background: band.color }} />
                        {band.label}, {band.range}
                    </li>
                ))}
            </ul>
        </figure>
    );
}
