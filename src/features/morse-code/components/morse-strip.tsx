import { MORSE_TO_CHAR } from '../constants';
import { normalizeMorse } from '../lib/morse-utils';

// Keeps a long message from filling the page with shapes; the text below still has all of it.
const MAX_LETTERS = 120;

function toWords(morse: string): string[][] {
    return normalizeMorse(morse)
        .split(/\/|\n| {3,}/)
        .map((word) => word.split(/\s+/).filter(Boolean))
        .filter((word) => word.length > 0);
}

/** The message as it would be punched on paper tape: a round hole for a dot, a slot for a dash. */
export function MorseStrip({ morse }: { morse: string }) {
    const all = toWords(morse);
    const total = all.reduce((sum, word) => sum + word.length, 0);
    // Each word gets what the words before it left over.
    const words = all
        .map((word, i) => {
            const before = all.slice(0, i).reduce((sum, earlier) => sum + earlier.length, 0);
            return word.slice(0, Math.max(0, MAX_LETTERS - before));
        })
        .filter((word) => word.length > 0);

    return (
        <figure className="theme-fixed -rotate-[0.4deg] bg-[#ffe08a] px-4 py-3 text-[#0a1a2a] shadow-soft">
            <div aria-hidden="true" className="flex max-h-56 flex-wrap gap-x-8 gap-y-3 overflow-hidden">
                {words.map((word, i) => (
                    <span key={i} className="flex flex-wrap gap-x-4 gap-y-3">
                        {word.map((code, j) => (
                            <span key={j} className="flex flex-col items-center gap-1">
                                <span className="flex h-3 items-center gap-1">
                                    {[...code].map((mark, k) => (
                                        <span
                                            key={k}
                                            className={`h-2.5 rounded-full bg-[#0a1a2a] ${mark === '-' ? 'w-6' : 'w-2.5'}`}
                                        />
                                    ))}
                                </span>
                                <span className="font-mono text-[0.9375rem] font-semibold">
                                    {MORSE_TO_CHAR[code] ?? '?'}
                                </span>
                            </span>
                        ))}
                    </span>
                ))}
            </div>
            <figcaption className="mt-2 text-[0.9375rem]">
                {total <= MAX_LETTERS
                    ? 'Round for a dot, long for a dash'
                    : `The tape shows the first ${MAX_LETTERS} letters`}
            </figcaption>
        </figure>
    );
}
