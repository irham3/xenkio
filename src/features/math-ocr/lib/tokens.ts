/**
 * Turns token ids back into text for a byte-level (RoBERTa style) vocabulary, where every byte is spelled
 * as a printable character.
 */
const PRINTABLE = [
    [0x21, 0x7e],
    [0xa1, 0xac],
    [0xae, 0xff],
];

function byteForCharacter(): Map<string, number> {
    const bytes = new Map<string, number>();
    let unprintable = 0;
    for (let byte = 0; byte < 256; byte++) {
        const printable = PRINTABLE.some(([from, to]) => byte >= from && byte <= to);
        bytes.set(String.fromCharCode(printable ? byte : 256 + unprintable++), byte);
    }
    return bytes;
}

export function decodeTokens(vocabulary: Record<string, number>, ids: number[]): string {
    const words = new Map(Object.entries(vocabulary).map(([word, id]) => [id, word]));
    const bytes = byteForCharacter();
    const spelled = ids.map((id) => words.get(id) ?? '').join('');
    return new TextDecoder().decode(Uint8Array.from(spelled, (character) => bytes.get(character) ?? 32)).trim();
}
