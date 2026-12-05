/** Turns "1-3, 5" into sorted, unique page numbers. Empty input selects every page. */
export function parsePageRange(input: string, pageCount: number): number[] {
    if (!input.trim()) return Array.from({ length: pageCount }, (_, index) => index + 1);

    const pages = new Set<number>();
    for (const part of input.split(',')) {
        if (!part.trim()) continue;
        const match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
        const first = Number(match?.[1]);
        const last = Number(match?.[2] ?? first);
        if (!match || first < 1 || last < first || last > pageCount) {
            throw new Error(
                `"${part.trim()}" is not a valid page selection. This PDF has ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}; use numbers like 1-3, 5.`,
            );
        }
        for (let page = first; page <= last; page++) pages.add(page);
    }
    if (pages.size === 0) throw new Error('Enter at least one page number.');
    return [...pages].sort((a, b) => a - b);
}
