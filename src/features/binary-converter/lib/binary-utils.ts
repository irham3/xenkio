export type BinarySeparator = 'space' | 'dash' | 'none';

export const SEPARATORS: { id: BinarySeparator; label: string; value: string }[] = [
    { id: 'space', label: 'Space', value: ' ' },
    { id: 'dash', label: 'Dash', value: '-' },
    { id: 'none', label: 'None', value: '' },
];

export interface BinaryConversion {
    output: string;
    byteCount: number;
    error?: string;
}

const failure = (error: string): BinaryConversion => ({ output: '', byteCount: 0, error });

export function encodeTextToBinary(input: string, separator: BinarySeparator): BinaryConversion {
    const bytes = new TextEncoder().encode(input);
    const separatorValue = SEPARATORS.find((item) => item.id === separator)?.value ?? ' ';
    const output = Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join(separatorValue);

    return { output, byteCount: bytes.length };
}

/** Spaces, line breaks and dashes may appear between any whole bytes, mixed with continuous runs. */
export function decodeBinaryToText(input: string): BinaryConversion {
    const groups = input.split(/[\s-]+/).filter(Boolean);

    const nonBinary = groups.find((group) => /[^01]/.test(group));
    if (nonBinary) {
        return failure(`Invalid binary group "${nonBinary.slice(0, 16)}". Only 0 and 1 are allowed.`);
    }

    const partial = groups.find((group) => group.length % 8 !== 0);
    if (partial) {
        return failure(`Group "${partial.slice(0, 16)}" has ${partial.length} bits. Each byte needs exactly 8 bits.`);
    }

    const bits = groups.join('');
    const bytes = new Uint8Array(bits.length / 8);
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    }

    try {
        // ignoreBOM keeps a leading U+FEFF so that encoding then decoding returns the input.
        const output = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
        return { output, byteCount: bytes.length };
    } catch {
        return failure('Could not decode the binary input as valid UTF-8 text.');
    }
}
