export interface DedupeOptions {
    caseSensitive: boolean;
    trimWhitespace: boolean;
    removeEmptyLines: boolean;
    sortOutput: boolean;
}

export interface DedupeResult {
    output: string;
    totalLines: number;
    uniqueLines: number;
    duplicatesRemoved: number;
    emptyRemoved: number;
}

export function removeDuplicates(input: string, options: DedupeOptions): DedupeResult {
    const lines = input.split(/\r\n|\r|\n/);
    // A final newline ends the last line; it is not an extra empty line.
    const endsWithNewline = lines.length > 1 && lines[lines.length - 1] === '';
    if (endsWithNewline || input === '') lines.pop();

    const seen = new Set<string>();
    const uniqueLines: string[] = [];
    let emptyRemoved = 0;

    for (const line of lines) {
        const processedLine = options.trimWhitespace ? line.trim() : line;

        if (options.removeEmptyLines && processedLine.trim() === '') {
            emptyRemoved++;
            continue;
        }

        // NFC so that composed and decomposed forms of the same text match.
        const normalized = processedLine.normalize('NFC');
        const key = options.caseSensitive ? normalized : normalized.toLowerCase();

        if (!seen.has(key)) {
            seen.add(key);
            uniqueLines.push(processedLine);
        }
    }

    if (options.sortOutput) {
        const collator = new Intl.Collator(undefined, { numeric: true });
        uniqueLines.sort(collator.compare);
    }

    return {
        output: uniqueLines.join('\n') + (endsWithNewline && uniqueLines.length > 0 ? '\n' : ''),
        totalLines: lines.length,
        uniqueLines: uniqueLines.length,
        duplicatesRemoved: lines.length - uniqueLines.length - emptyRemoved,
        emptyRemoved,
    };
}
