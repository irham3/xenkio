'use client';

const MOST_DRAWN = 12;

/** One bill, torn into as many strips as there are people. */
export function ShareStrips({ shares }: { shares: string[] }) {
    const drawn = shares.slice(0, MOST_DRAWN);

    return (
        <figure aria-hidden="true" className="theme-fixed mt-8">
            <ul className="flex flex-wrap gap-x-1.5 gap-y-4 drop-shadow-[0_6px_8px_var(--color-shade)]">
                {drawn.map((share, index) => (
                    <li
                        key={index}
                        className={`receipt-paper flex min-h-36 min-w-20 flex-1 flex-col items-center justify-between gap-6 px-2! pt-4! pb-6! text-center text-[#0a1a2a] ${index % 2 ? 'rotate-1' : '-rotate-1'}`}
                    >
                        <span>Person {index + 1}</span>
                        <strong className="font-semibold tabular-nums">{share}</strong>
                    </li>
                ))}
            </ul>
            {shares.length > drawn.length && (
                <figcaption className="mt-2 text-ink">and {shares.length - drawn.length} more</figcaption>
            )}
        </figure>
    );
}
