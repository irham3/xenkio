/** A phone on its data cable, showing what the screen looks like in the chosen mode. */
export function DevicePicture({ bootloader }: { bootloader: boolean }) {
    return (
        <svg viewBox="0 0 320 240" aria-hidden="true" className="h-auto w-full max-w-sm self-center">
            <path
                d="M92 196v14c0 14 10 22 26 22h120c30 0 24-40 82-40"
                fill="none"
                stroke="var(--color-gray-400)"
                strokeWidth="7"
            />
            <rect x="30" y="8" width="124" height="190" rx="20" fill="#16222f" />
            <rect x="38" y="20" width="108" height="164" rx="8" fill={bootloader ? '#05070a' : '#dcecf7'} />
            <rect x="78" y="194" width="28" height="12" rx="2" fill="var(--color-gray-500)" />
            {bootloader ? (
                <g fill="#f4f1e6" fontFamily="var(--font-mono)" fontSize="11">
                    <text x="46" y="52" fill="#ffd257" fontSize="12">
                        FASTBOOT
                    </text>
                    <text x="46" y="72">
                        volume down
                    </text>
                    <text x="46" y="86">
                        + power
                    </text>
                </g>
            ) : (
                <g>
                    <rect x="46" y="60" width="92" height="76" rx="6" fill="#fff" />
                    <g fill="#0a1a2a" fontSize="10">
                        <text x="54" y="80" fontWeight="700">
                            Allow USB
                        </text>
                        <text x="54" y="93" fontWeight="700">
                            debugging?
                        </text>
                        <text x="130" y="124" textAnchor="end" fill="#0b6aa8" fontWeight="700">
                            Allow
                        </text>
                    </g>
                </g>
            )}
        </svg>
    );
}
