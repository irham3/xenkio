const START = 0;
/** 2038-01-19 03:14:07 UTC, where a signed 32-bit count of seconds runs out. */
const END = 2_147_483_647;

interface EpochStripProps {
    live: number;
    chosen: number | null;
}

/** The count of seconds as a strip of film from 1970 to 2038, with today and the chosen moment on it. */
export function EpochStrip({ live, chosen }: EpochStripProps) {
    const at = (seconds: number) => `${Math.min(Math.max((seconds - START) / (END - START), 0), 1) * 100}%`;

    return (
        <figure className="mt-10">
            <div aria-hidden="true" className="theme-fixed relative h-14 border-y-8 border-[#0a1a2a] bg-[#fffdf6]">
                {live > 0 && <span className="absolute inset-y-0 left-0 bg-[#ffe08a]" style={{ width: at(live) }} />}
                {chosen !== null && (
                    <span
                        className="absolute -inset-y-4 w-1 -translate-x-1/2 bg-[#d9480f]"
                        style={{ left: at(chosen) }}
                    />
                )}
            </div>
            <div aria-hidden="true" className="mt-4 flex justify-between text-ink">
                <span>1970</span>
                <span>2038</span>
            </div>
            <figcaption className="text-gray-600">
                Yellow is the time already counted
                {chosen !== null && ', the red mark is your moment'}
            </figcaption>
        </figure>
    );
}
