export type SwapMode = 'space-to-newline' | 'newline-to-space';

// Horizontal whitespace, leaving non-breaking spaces alone.
const SPACES = /[^\S\r\n\u2028\u2029\u00a0\u202f\ufeff]+/g;

export function applySwap(text: string, mode: SwapMode): string {
    const lines = text.split(/\r\n|\r|\n|\u2028|\u2029/);

    switch (mode) {
        case 'space-to-newline':
            // Blank lines and the final newline survive; edge spaces add no empty lines.
            return lines.map((line) => line.split(SPACES).filter(Boolean).join('\n')).join('\n');
        case 'newline-to-space':
            // Only line edges are trimmed, so spacing inside a line is kept as typed.
            return lines
                .map((line) => line.trim())
                .filter(Boolean)
                .join(' ');
    }
}
