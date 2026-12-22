import type { ComplexityClass } from '../lib/growth';

const WIDTH = 400;
const HEIGHT = 200;
const N_MAX = 10;
const OPS_MAX = 40;
/** n³ and n! leave the top close together, so their names are pushed apart. */
const NUDGE: Partial<Record<ComplexityClass, number>> = { 'O(n³)': -8, 'O(n!)': 8 };

/** Stirling's formula: factorial between whole numbers, so the line draws smoothly. */
const factorial = (n: number) => Math.sqrt(2 * Math.PI * n) * (n / Math.E) ** n * (1 + 1 / (12 * n));

const CURVES: { tier: ComplexityClass; grow: (n: number) => number }[] = [
    { tier: 'O(1)', grow: () => 1 },
    { tier: 'O(log n)', grow: Math.log2 },
    { tier: 'O(n)', grow: (n) => n },
    { tier: 'O(n log n)', grow: (n) => n * Math.log2(n) },
    { tier: 'O(n²)', grow: (n) => n ** 2 },
    { tier: 'O(n³)', grow: (n) => n ** 3 },
    { tier: 'O(2ⁿ)', grow: (n) => 2 ** n },
    { tier: 'O(n!)', grow: factorial },
];

const x = (n: number) => ((n - 1) / (N_MAX - 1)) * WIDTH;
const y = (ops: number) => HEIGHT - (ops / OPS_MAX) * HEIGHT;

function trace(grow: (n: number) => number) {
    const points: { px: number; py: number }[] = [];
    for (let n = 1; n <= N_MAX + 0.001; n += 0.1) {
        const ops = grow(n);
        if (ops > OPS_MAX) break;
        points.push({ px: x(n), py: y(ops) });
    }
    return points;
}

/** Work against input size, every class on one pair of axes, yours drawn heavy. */
export function GrowthGraph({ time, space }: { time?: string; space?: string }) {
    return (
        <figure className="mt-8">
            <svg
                viewBox={`-4 -18 ${WIDTH + 70} ${HEIGHT + 24}`}
                role="img"
                aria-label={
                    time
                        ? `Growth curves with time ${time} drawn heavy and space ${space} dashed`
                        : 'Growth curves of the common complexity classes'
                }
                className="w-full max-w-xl text-ink"
            >
                <path d={`M0 -10V${HEIGHT}H${WIDTH + 20}`} fill="none" stroke="currentColor" strokeWidth="2" />
                {CURVES.map(({ tier, grow }) => {
                    const points = trace(grow);
                    const end = points[points.length - 1];
                    const isTime = tier === time;
                    const isSpace = tier === space;
                    const atTop = end.px < WIDTH - 2;
                    return (
                        <g key={tier}>
                            <polyline
                                points={points.map((p) => `${p.px},${p.py}`).join(' ')}
                                fill="none"
                                className={isTime ? 'stroke-primary-600' : 'stroke-current'}
                                strokeWidth={isTime ? 5 : isSpace ? 3 : 1}
                                strokeDasharray={isSpace && !isTime ? '7 5' : undefined}
                            />
                            <text
                                x={(atTop ? end.px : end.px + 6) + (NUDGE[tier] ?? 0)}
                                y={atTop ? -5 : end.py + 4}
                                textAnchor={atTop ? 'middle' : 'start'}
                                fontSize="13"
                                fontWeight={isTime || isSpace ? 700 : 400}
                                fill="currentColor"
                            >
                                {tier.slice(2, -1)}
                            </text>
                        </g>
                    );
                })}
            </svg>
            <figcaption className="text-gray-600">
                Steps as the input grows
                {time ? '. The heavy line is your time, the dashed one your space' : ''}
            </figcaption>
        </figure>
    );
}
