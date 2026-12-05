export type ParsedRanges = { groups: number[][] } | { error: string };

const RANGE_PART = /^(\d*)\s*(-?)\s*(\d*)$/;

/**
 * Parses "1-3, 5, 8-" into one list of 1-based page numbers per comma separated part.
 * Open ends run to the first or last page; "5-3" yields the pages in reverse order.
 */
export function parsePageRanges(input: string, pageCount: number): ParsedRanges {
    const parts = input
        .replace(/[–—]/g, '-')
        .split(/[,;]/)
        .map((part) => part.trim())
        .filter(Boolean);
    if (parts.length === 0) return { error: 'Enter at least one page number' };

    const groups: number[][] = [];
    for (const part of parts) {
        const match = RANGE_PART.exec(part);
        const [, from = '', dash = '', to = ''] = match ?? [];
        const isNumber = !dash && from !== '' && to === '';
        if (!match || (!isNumber && !(dash && (from || to)))) return { error: `"${part}" is not a page or range` };

        const start = from ? Number(from) : 1;
        const end = isNumber ? start : to ? Number(to) : pageCount;
        const outside = [start, end].find((page) => page < 1 || page > pageCount);
        if (outside !== undefined) return { error: `Page ${outside} is out of range (1-${pageCount})` };

        const step = start <= end ? 1 : -1;
        groups.push(Array.from({ length: Math.abs(end - start) + 1 }, (_, i) => start + i * step));
    }
    return { groups };
}

/** Formats page numbers as a compact range string, e.g. [1,2,3,5] -> "1-3, 5". */
export function formatPageRanges(pages: number[]): string {
    const sorted = [...pages].sort((a, b) => a - b);
    const ranges: string[] = [];
    for (let i = 0; i < sorted.length; i++) {
        const start = sorted[i];
        while (sorted[i + 1] === sorted[i] + 1) i++;
        ranges.push(start === sorted[i] ? `${start}` : `${start}-${sorted[i]}`);
    }
    return ranges.join(', ');
}
