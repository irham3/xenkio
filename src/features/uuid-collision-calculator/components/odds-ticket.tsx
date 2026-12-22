import { formatCount } from '../lib/collision-utils';

/** The chance said the way people hold it: one in so many, printed on a lottery ticket. */
export function OddsTicket({ probability }: { probability: number }) {
    const odds = probability > 0 ? Math.max(1, Math.round(1 / probability)) : null;

    return (
        <figure className="theme-fixed mt-8 -rotate-1 bg-[#ffe08a] text-[#0a1a2a] shadow-[4px_4px_0_#0a1a2a]">
            <div className="border-b-2 border-dashed border-[#0a1a2a] px-5 py-2 font-medium">One clash ticket</div>
            <figcaption className="px-5 py-4">
                <span className="block">Odds that two IDs match</span>
                <span className="block text-3xl font-semibold break-words tabular-nums">
                    {odds === null ? 'Too small to print' : `1 in ${formatCount(odds)}`}
                </span>
            </figcaption>
        </figure>
    );
}
