'use client';

interface ScaleProps {
    value: number;
    convert: (value: number) => number;
    fromSymbol: string;
    toSymbol: string;
}

const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 4 });
const label = (value: number) =>
    value !== 0 && Math.abs(value) < 0.001 ? value.toExponential(1) : short.format(value);

/** The first round number at or above a value: 1, 2, 5 or 10 times a power of ten. */
function ceiling(value: number) {
    const power = 10 ** Math.floor(Math.log10(value));
    return ([1, 2, 5, 10].find((step) => step * power >= value) ?? 10) * power;
}

/** One ruler marked in both units, so the same spot reads as either. */
export function Scale({ value, convert, fromSymbol, toSymbol }: ScaleProps) {
    const reach = ceiling(Math.abs(value) * 1.25 || 10);
    const from = value < 0 ? -reach : 0;
    const to = value < 0 ? 0 : reach;
    const at = ((value - from) / (to - from)) * 100;
    const stops = [0, 25, 50, 75, 100];

    const marks = (read: (value: number) => number, symbol: string) => (
        <div className="relative h-7 tabular-nums">
            {stops.map((stop) => (
                <span
                    key={stop}
                    className={`absolute whitespace-nowrap ${stop % 50 ? 'hidden sm:block' : ''}`}
                    style={{ left: `${stop}%`, translate: `-${stop}%` }}
                >
                    {label(read(from + ((to - from) * stop) / 100))} {symbol}
                </span>
            ))}
        </div>
    );

    return (
        <figure aria-hidden="true" className="theme-fixed mt-8 bg-[#ffe08a] px-4 py-2 text-[#0a1a2a] shadow-soft">
            {marks((point) => point, fromSymbol)}
            <div className="relative h-14">
                <span
                    className="absolute inset-x-0 top-0 h-3"
                    style={{ background: 'repeating-linear-gradient(90deg,#0a1a2a 0 1px,transparent 1px 2.5%)' }}
                />
                <span
                    className="absolute inset-x-0 bottom-0 h-3"
                    style={{ background: 'repeating-linear-gradient(90deg,#0a1a2a 0 1px,transparent 1px 2.5%)' }}
                />
                <span className="absolute inset-y-0 w-1 -translate-x-1/2 bg-[#b3261e]" style={{ left: `${at}%` }} />
            </div>
            {marks(convert, toSymbol)}
        </figure>
    );
}
