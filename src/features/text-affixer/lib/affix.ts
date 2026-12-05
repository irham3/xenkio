export type AffixMode = 'lines' | 'whole';

interface AffixResult {
    output: string;
    affectedCount: number;
}

export function addAffixes(
    text: string,
    prefix: string,
    suffix: string,
    mode: AffixMode,
    skipEmptyLines: boolean,
): AffixResult {
    if (mode === 'whole') {
        return {
            output: `${prefix}${text}${suffix}`,
            affectedCount: text ? 1 : 0,
        };
    }

    let affectedCount = 0;
    const lf = text.replace(/\r\n?/g, '\n');
    // The final newline ends the last line; it is not an empty line to affix.
    const trailingNewline = lf.endsWith('\n') ? '\n' : '';
    const output = lf
        .slice(0, lf.length - trailingNewline.length)
        .split('\n')
        .map((line) => {
            if (skipEmptyLines && line.trim().length === 0) {
                return line;
            }

            affectedCount++;
            return `${prefix}${line}${suffix}`;
        })
        .join('\n');

    return { output: output + trailingNewline, affectedCount };
}
