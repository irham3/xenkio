/** Sand still to fall above, sand fallen below. */
export function Hourglass({ fraction, className }: { fraction: number; className?: string }) {
    const top = 46 * fraction;
    const bottom = 46 * (1 - fraction);

    return (
        <svg viewBox="0 0 70 120" aria-hidden="true" className={`theme-fixed ${className ?? ''}`}>
            <path d="M10 10H60L60 22L40 60L60 98V110H10V98L30 60L10 22Z" fill="#fffdf6" />
            <clipPath id="glass-top">
                <path d="M10 10H60V22L38 60H32L10 22Z" />
            </clipPath>
            <clipPath id="glass-bottom">
                <path d="M32 60H38L60 98V110H10V98Z" />
            </clipPath>
            <rect x="0" y={60 - top} width="70" height={top} fill="#f7a35c" clipPath="url(#glass-top)" />
            <rect x="0" y={110 - bottom} width="70" height={bottom} fill="#f7a35c" clipPath="url(#glass-bottom)" />
            <path
                d="M10 10H60V22L40 60L60 98V110H10V98L30 60L10 22ZM2 8H68M2 112H68"
                fill="none"
                stroke="#0a1a2a"
                strokeWidth="4"
                strokeLinejoin="round"
            />
        </svg>
    );
}
