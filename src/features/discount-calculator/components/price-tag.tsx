'use client';

/** The shop tag: the old price struck out, the new one large. */
export function PriceTag({ was, now, off }: { was: string; now: string; off: string | null }) {
    return (
        <figure className="theme-fixed mt-8 w-fit max-w-full -rotate-2 drop-shadow-[0_8px_10px_var(--color-shade)]">
            <div className="relative bg-[#ffd84d] py-5 pr-8 pl-20 text-[#0a1a2a] [clip-path:polygon(3.5rem_0,100%_0,100%_100%,3.5rem_100%,0_50%)]">
                <span
                    aria-hidden="true"
                    className="absolute top-1/2 left-9 size-5 -translate-y-1/2 rounded-full border-4 border-[#0a1a2a] bg-white"
                />
                {off && (
                    <p className="text-lg font-semibold tabular-nums">
                        {off}% off <s className="ml-3 font-normal">{was}</s>
                    </p>
                )}
                <p className="text-5xl leading-tight font-semibold tracking-tight break-all tabular-nums">{now}</p>
            </div>
        </figure>
    );
}
