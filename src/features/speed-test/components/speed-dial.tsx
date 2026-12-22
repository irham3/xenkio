const MAX = 1000;
const TICKS = [0, 10, 50, 100, 250, 500, MAX];
const CENTRE = 160;

/** The scale spreads out the low speeds, where most connections are. */
const angleFor = (value: number) => -120 + Math.sqrt(Math.min(Math.max(value, 0), MAX) / MAX) * 240;

const pointAt = (angle: number, radius: number) => ({
    x: CENTRE + radius * Math.sin((angle * Math.PI) / 180),
    y: CENTRE - radius * Math.cos((angle * Math.PI) / 180),
});

export function SpeedDial({ value }: { value: number | null }) {
    const from = pointAt(-120, 132);
    const to = pointAt(120, 132);
    return (
        <svg viewBox="0 0 320 250" aria-hidden="true" className="h-auto w-full max-w-md">
            <path
                d={`M ${from.x} ${from.y} A 132 132 0 1 1 ${to.x} ${to.y}`}
                fill="none"
                stroke="var(--color-gray-400)"
                strokeWidth="3"
            />
            {TICKS.map((tick) => {
                const angle = angleFor(tick);
                const outer = pointAt(angle, 132);
                const inner = pointAt(angle, 120);
                const label = pointAt(angle, 103);
                return (
                    <g key={tick}>
                        <line
                            x1={outer.x}
                            y1={outer.y}
                            x2={inner.x}
                            y2={inner.y}
                            stroke="var(--color-gray-500)"
                            strokeWidth="3"
                        />
                        <text
                            x={label.x}
                            y={label.y + 5}
                            textAnchor="middle"
                            fontSize="14"
                            fill="var(--color-gray-600)"
                        >
                            {tick}
                        </text>
                    </g>
                );
            })}
            <g
                style={{
                    transform: `rotate(${angleFor(value ?? 0)}deg)`,
                    transformOrigin: `${CENTRE}px ${CENTRE}px`,
                    transition: 'transform 0.4s ease',
                }}
                className="motion-reduce:transition-none!"
            >
                <path d={`M ${CENTRE - 5} ${CENTRE} L ${CENTRE} 76 L ${CENTRE + 5} ${CENTRE} Z`} fill="#c2412d" />
            </g>
            <circle cx={CENTRE} cy={CENTRE} r="10" fill="var(--color-ink)" />
        </svg>
    );
}
