/** One run of pages, 1-based and inclusive. `to` is null for "to the last page". */
interface Run {
    from: number;
    to: number | null;
}

export type ParsedRange = { ok: true; runs: Run[] } | { ok: false; error: string };

export const RANGE_HINT = 'Use page numbers and ranges such as 2-5, 8, 10-';

/**
 * Reads a page list such as "1-3, 5, 8-". Empty means every page. A run with no end ("8-")
 * goes to the last page, and a run with no start ("-3") begins at page 1.
 */
export function parsePageRange(input: string): ParsedRange {
    const text = input.trim();
    if (!text) return { ok: true, runs: [{ from: 1, to: null }] };
    const runs: Run[] = [];
    for (const part of text.split(/[,;\s]+/).filter(Boolean)) {
        const match = /^(\d*)\s*[-–]\s*(\d*)$/.exec(part) ?? /^(\d+)$/.exec(part);
        if (!match) return { ok: false, error: RANGE_HINT };
        const single = match.length === 2;
        const from = match[1] ? Number(match[1]) : 1;
        const to = single ? from : match[2] ? Number(match[2]) : null;
        if (from < 1 || (to !== null && to < from)) return { ok: false, error: RANGE_HINT };
        if (!single && !match[1] && !match[2]) return { ok: false, error: RANGE_HINT };
        runs.push({ from, to });
    }
    return { ok: true, runs };
}

/** 0-based indices of the chosen pages in a document of `pageCount` pages, in order, without repeats. */
export function selectedPages(runs: Run[], pageCount: number): number[] {
    const chosen = new Set<number>();
    for (const { from, to } of runs) {
        const last = Math.min(to ?? pageCount, pageCount);
        for (let page = from; page <= last; page++) chosen.add(page - 1);
    }
    return [...chosen].sort((a, b) => a - b);
}
