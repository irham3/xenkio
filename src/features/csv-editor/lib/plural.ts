/** `word` or `words`, to agree with `count`. */
export function plural(count: number, word: string): string {
    return count === 1 ? word : `${word}s`;
}
