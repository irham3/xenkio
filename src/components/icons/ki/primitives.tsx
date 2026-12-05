import type { ReactNode } from 'react';

// Grammar: faded white is what the user brings in, solid white is the result.
// A glyph receives its category colour for marks drawn on solid white.
export type Glyph = (color: string) => ReactNode;

const WHITE = '#fff';

type Paint = { o?: number; c?: string };
type Area = { x: number; y: number; w: number; h: number };

/** Page with a cut corner. */
export function Sheet({ x, y, w, h, o = 1, f = 5 }: Area & { o?: number; f?: number }) {
    const d = `M${x + 2} ${y}H${x + w - f}L${x + w} ${y + f}V${y + h - 2}Q${x + w} ${y + h} ${x + w - 2} ${y + h}H${x + 2}Q${x} ${y + h} ${x} ${y + h - 2}V${y + 2}Q${x} ${y} ${x + 2} ${y}Z`;
    return <Shape d={d} o={o} />;
}

export function Box({ x, y, w, h, rx = 1.5, o = 1, c = WHITE }: Area & Paint & { rx?: number }) {
    return <rect x={x} y={y} width={w} height={h} rx={rx} fill={c} fillOpacity={o} />;
}

export function Shape({ d, o = 1, c = WHITE }: Paint & { d: string }) {
    return <path d={d} fill={c} fillOpacity={o} />;
}

export function Line({ d, w = 3, o = 1, c = WHITE }: Paint & { d: string; w?: number }) {
    return (
        <path
            d={d}
            fill="none"
            stroke={c}
            strokeOpacity={o}
            strokeWidth={w}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    );
}

export function Dot({ x, y, r, o = 1, c = WHITE }: Paint & { x: number; y: number; r: number }) {
    return <circle cx={x} cy={y} r={r} fill={c} fillOpacity={o} />;
}

export function Ring({ x, y, r, w = 3, o = 1, c = WHITE }: Paint & { x: number; y: number; r: number; w?: number }) {
    return <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeOpacity={o} strokeWidth={w} />;
}

/** Landscape silhouette that marks something as a picture. */
export function Hills({ x, y, w, h, o, c }: Area & Paint) {
    const d = `M${x} ${y + h}L${x + w * 0.36} ${y}L${x + w * 0.6} ${y + h * 0.6}L${x + w * 0.76} ${y + h * 0.35}L${x + w} ${y + h}Z`;
    return <Shape d={d} o={o} c={c} />;
}

/** The logo's x. Only for tools that lock or encode. */
export function Cross({ x, y, r, w = 3.4, c }: { x: number; y: number; r: number; w?: number; c?: string }) {
    return <Line d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} w={w} c={c} />;
}
