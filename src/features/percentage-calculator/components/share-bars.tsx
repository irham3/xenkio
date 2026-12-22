'use client';

import { formatNumber, parseNumber } from '../lib/percentage-utils';

interface ShareBarsProps {
    mode: string;
    state: {
        percentOfPercent: string;
        percentOfValue: string;
        percentIsPart: string;
        percentIsWhole: string;
        wholePart: string;
        wholePercent: string;
        changeFrom: string;
        changeTo: string;
        adjustValue: string;
        adjustPercent: string;
        adjustmentDirection: 'increase' | 'decrease';
    };
}

interface Bar {
    label: string;
    value: number;
}

function barsFor(mode: string, state: ShareBarsProps['state']): Bar[] {
    const read = parseNumber;
    if (mode === 'percentChange') {
        return [
            { label: 'Before', value: read(state.changeFrom) },
            { label: 'After', value: read(state.changeTo) },
        ];
    }
    if (mode === 'adjustByPercent') {
        const value = read(state.adjustValue);
        const sign = state.adjustmentDirection === 'increase' ? 1 : -1;
        return [
            { label: 'Before', value },
            { label: 'After', value: value * (1 + (sign * read(state.adjustPercent)) / 100) },
        ];
    }
    const [part, whole] =
        mode === 'percentOf'
            ? [(read(state.percentOfPercent) * read(state.percentOfValue)) / 100, read(state.percentOfValue)]
            : mode === 'percentIs'
              ? [read(state.percentIsPart), read(state.percentIsWhole)]
              : [read(state.wholePart), (read(state.wholePart) * 100) / read(state.wholePercent)];
    return [
        { label: 'Part', value: part },
        { label: 'Total', value: whole },
    ];
}

/** The two amounts of the sum, drawn to the same scale. */
export function ShareBars({ mode, state }: ShareBarsProps) {
    const bars = barsFor(mode, state);
    const longest = Math.max(...bars.map((bar) => bar.value));
    // Negative amounts have no length to draw
    if (!(longest > 0) || bars.some((bar) => !(bar.value >= 0) || !Number.isFinite(bar.value))) return null;

    return (
        <dl className="mt-8 space-y-4">
            {bars.map((bar, index) => (
                <div key={bar.label}>
                    <dt className="sr-only">{bar.label}</dt>
                    <dd>
                        <span
                            aria-hidden="true"
                            className={`block h-10 border-2 border-ink ${index === 0 ? 'bg-[#ffd84d]' : 'bg-[#9ed3f2]'}`}
                            style={{ width: `${(bar.value / longest) * 100}%` }}
                        />
                    </dd>
                    <dd className="mt-1 text-ink">
                        {bar.label} {formatNumber(bar.value)}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
