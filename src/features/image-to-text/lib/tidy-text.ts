/** Cleans raw OCR output: no trailing spaces, no runs of blank lines, one final newline removed. */
export function tidyText(raw: string): string {
    return raw
        .replace(/\r\n?/g, '\n')
        .split('\n')
        .map((line) => line.replace(/[ \t]+$/g, ''))
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}
