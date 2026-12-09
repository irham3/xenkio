export type Delimiter = ',' | ';' | '\t' | '|';

export const DELIMITERS: { value: Delimiter; label: string }[] = [
    { value: ',', label: 'Comma' },
    { value: ';', label: 'Semicolon' },
    { value: '\t', label: 'Tab' },
    { value: '|', label: 'Pipe' },
];

const MAX_RECORDS = 50;

/** Field count of each record in `sample` when split on `delimiter`; quoted delimiters and line breaks are skipped. */
function fieldCounts(sample: string, delimiter: Delimiter): number[] {
    const counts: number[] = [];
    let fields = 1;
    let quoted = false;
    let empty = true;
    for (let index = 0; index < sample.length && counts.length < MAX_RECORDS; index++) {
        const char = sample[index];
        if (char === '"') {
            // A doubled quote inside a quoted field is an escaped quote, not the end of the field.
            if (quoted && sample[index + 1] === '"') index++;
            else quoted = !quoted;
            empty = false;
        } else if (!quoted && char === delimiter) {
            fields++;
            empty = false;
        } else if (!quoted && (char === '\n' || char === '\r')) {
            if (char === '\r' && sample[index + 1] === '\n') index++;
            if (!empty) counts.push(fields);
            fields = 1;
            empty = true;
        } else {
            empty = false;
        }
    }
    // A record without a line break after it may be cut off, so it only counts when it is the only one.
    if (!empty && counts.length === 0) counts.push(fields);
    return counts;
}

function mostCommon(values: number[]): { value: number; share: number } {
    const tally = new Map<number, number>();
    for (const value of values) tally.set(value, (tally.get(value) ?? 0) + 1);
    let best = { value: 1, count: 0 };
    for (const [value, count] of tally) {
        if (count > best.count || (count === best.count && value > best.value)) best = { value, count };
    }
    return { value: best.value, share: values.length > 0 ? best.count / values.length : 0 };
}

/**
 * Picks the delimiter that splits the first records of `sample` into the most consistent number of
 * fields, then the most fields. Falls back to a comma when nothing splits a line.
 */
export function detectDelimiter(sample: string): Delimiter {
    let best: { delimiter: Delimiter; share: number; fields: number } = { delimiter: ',', share: 0, fields: 1 };
    for (const { value: delimiter } of DELIMITERS) {
        const { value: fields, share } = mostCommon(fieldCounts(sample, delimiter));
        if (fields < 2) continue;
        if (share > best.share || (share === best.share && fields > best.fields)) {
            best = { delimiter, share, fields };
        }
    }
    return best.delimiter;
}
