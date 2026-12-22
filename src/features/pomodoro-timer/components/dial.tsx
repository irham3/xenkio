/** A kitchen timer face: the red slice is the time still left. */
export function Dial({ progress }: { progress: number }) {
    return (
        <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="theme-fixed w-full max-w-xs justify-self-center drop-shadow-[5px_6px_0_#0a1a2a33]"
        >
            <circle cx="50" cy="50" r="48" fill="#fffdf6" stroke="#0a1a2a" strokeWidth="2" />
            <circle
                cx="50"
                cy="50"
                r="20"
                fill="none"
                stroke="#e8553e"
                strokeWidth="40"
                pathLength={100}
                strokeDasharray={`${progress} 100`}
                transform="rotate(-90 50 50)"
            />
            {Array.from({ length: 60 }, (_, i) => (
                <line
                    key={i}
                    x1="50"
                    y1="4"
                    x2="50"
                    y2={i % 5 === 0 ? 11 : 7}
                    stroke="#0a1a2a"
                    strokeWidth={i % 5 === 0 ? 1.6 : 0.7}
                    transform={`rotate(${i * 6} 50 50)`}
                />
            ))}
            <line
                x1="50"
                y1="50"
                x2="50"
                y2="12"
                stroke="#0a1a2a"
                strokeWidth="2.5"
                transform={`rotate(${progress * 3.6} 50 50)`}
            />
            <circle cx="50" cy="50" r="5" fill="#0a1a2a" />
        </svg>
    );
}
