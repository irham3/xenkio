export type SortMode =
    | 'original'
    | 'alpha-asc'
    | 'alpha-desc'
    | 'natural-asc'
    | 'natural-desc'
    | 'numeric-asc'
    | 'numeric-desc'
    | 'length-asc'
    | 'length-desc'
    | 'reverse'
    | 'shuffle';

export type Delimiter = 'line' | 'comma' | 'semicolon' | 'space' | 'tab' | 'pipe';

export const DELIMITERS: { id: Delimiter; label: string; split: RegExp | string; join: string }[] = [
    { id: 'line', label: 'New line', split: /\r\n|\r|\n/, join: '\n' },
    { id: 'comma', label: 'Comma', split: ',', join: ', ' },
    { id: 'semicolon', label: 'Semicolon', split: ';', join: '; ' },
    { id: 'space', label: 'Space', split: /\s+/, join: ' ' },
    { id: 'tab', label: 'Tab', split: '\t', join: '\t' },
    { id: 'pipe', label: 'Pipe', split: '|', join: ' | ' },
];

export interface SortOptions {
    mode: SortMode;
    delimiter: Delimiter;
    caseSensitive: boolean;
    removeDuplicates: boolean;
    trimItems: boolean;
    removeEmpty: boolean;
}

export function splitItems(
    input: string,
    { delimiter, trimItems, removeEmpty }: Pick<SortOptions, 'delimiter' | 'trimItems' | 'removeEmpty'>,
): string[] {
    const split = DELIMITERS.find((d) => d.id === delimiter)?.split ?? '\n';
    // The final newline ends the text; it is not an extra item.
    let items = input.replace(/(?:\r\n|\r|\n)$/, '').split(split);
    if (trimItems) items = items.map((s) => s.trim());
    if (removeEmpty) items = items.filter((s) => s.length > 0);
    return items;
}

// First number in the item. A hyphen counts as a minus sign only when it does not
// join words ("item-5" is 5), and "1,234.5" keeps its thousands groups.
export function parseNumber(text: string): number {
    const match = text.match(
        /(?:(?<![\p{L}\p{N}])[-−])?(?:(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?|(?<![\p{L}\p{N}])\.\d+)(?:[eE][+-]?\d+)?/u,
    );
    return match ? Number(match[0].replace(/,/g, '').replace('−', '-')) : NaN;
}

// Items without a number go last in both directions.
function sortNumeric(items: string[], direction: 1 | -1): string[] {
    return items
        .map((item) => ({ item, value: parseNumber(item) }))
        .sort((a, b) => {
            if (Number.isNaN(a.value) || Number.isNaN(b.value)) {
                return Number(Number.isNaN(a.value)) - Number(Number.isNaN(b.value));
            }
            return a.value === b.value ? 0 : a.value > b.value ? direction : -direction;
        })
        .map(({ item }) => item);
}

// Length in user-perceived characters, so an emoji or accented letter counts once.
function sortByLength(items: string[], direction: 1 | -1, collator: Intl.Collator): string[] {
    const segmenter = new Intl.Segmenter();
    const length = (item: string) =>
        /^[\x20-\x7e\t]*$/.test(item) ? item.length : Array.from(segmenter.segment(item)).length;

    return items
        .map((item) => ({ item, length: length(item) }))
        .sort((a, b) => direction * (a.length - b.length) || collator.compare(a.item, b.item))
        .map(({ item }) => item);
}

function shuffle(items: string[]): string[] {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function sortItems(items: string[], mode: SortMode, caseSensitive: boolean): string[] {
    const options: Intl.CollatorOptions = caseSensitive
        ? { sensitivity: 'variant', caseFirst: 'upper' }
        : { sensitivity: 'accent' };
    const alpha = new Intl.Collator(undefined, options);
    const natural = new Intl.Collator(undefined, { ...options, numeric: true });

    switch (mode) {
        case 'original':
            return items;
        case 'alpha-asc':
            return items.sort(alpha.compare);
        case 'alpha-desc':
            return items.sort((a, b) => alpha.compare(b, a));
        case 'natural-asc':
            return items.sort(natural.compare);
        case 'natural-desc':
            return items.sort((a, b) => natural.compare(b, a));
        case 'numeric-asc':
            return sortNumeric(items, 1);
        case 'numeric-desc':
            return sortNumeric(items, -1);
        case 'length-asc':
            return sortByLength(items, 1, alpha);
        case 'length-desc':
            return sortByLength(items, -1, alpha);
        case 'reverse':
            return items.reverse();
        case 'shuffle':
            return shuffle(items);
    }
}

export function sortText(input: string, options: SortOptions): { output: string; count: number; duplicates: number } {
    let items = splitItems(input, options);

    const total = items.length;
    if (options.removeDuplicates) {
        const seen = new Set<string>();
        items = items.filter((item) => {
            const normalized = item.normalize('NFC');
            const key = options.caseSensitive ? normalized : normalized.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    const duplicates = total - items.length;
    const sorted = sortItems(items, options.mode, options.caseSensitive);
    const join = DELIMITERS.find((d) => d.id === options.delimiter)?.join ?? '\n';
    // Untrimmed items keep their own spacing, so add none.
    const separator = options.trimItems || options.delimiter === 'space' ? join : join.trim() || join;
    const trailingNewline = options.delimiter === 'line' && /[\r\n]$/.test(input) && sorted.length > 0 ? '\n' : '';

    return { output: sorted.join(separator) + trailingNewline, count: sorted.length, duplicates };
}
