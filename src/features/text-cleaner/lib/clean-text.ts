export type CleaningKey =
    'trimLines' | 'multipleSpaces' | 'blankLines' | 'duplicateLines' | 'trailingNewlines' | 'tabs';

export type CleaningOptions = Record<CleaningKey, boolean>;

const SPACES_PER_TAB = 4;
// Runs of any horizontal whitespace, including non-breaking and ideographic spaces.
const SPACE_RUN = /[^\S\t\r\n]{2,}/g;

export function cleanText(text: string, options: CleaningOptions): string {
    let lines = text.split(/\r\n|\r|\n/);

    if (options.trimLines) {
        lines = lines.map((line) => line.trim());
    }

    if (options.multipleSpaces) {
        lines = lines.map((line) => line.replace(SPACE_RUN, ' '));
    }

    if (options.tabs) {
        lines = lines.map((line) => line.replace(/\t/g, ' '.repeat(SPACES_PER_TAB)));
    }

    if (options.blankLines) {
        lines = lines.filter((line) => line.trim().length > 0);
    }

    if (options.duplicateLines) {
        lines = lines.filter((line, index) => index === 0 || line !== lines[index - 1]);
    }

    // A loop, because /\n+$/ backtracks quadratically on long runs of newlines.
    if (options.trailingNewlines) {
        let end = lines.length;
        while (end > 0 && lines[end - 1].trim() === '') end--;
        lines = lines.slice(0, end);
    }

    return lines.join('\n');
}
