import { table, type Font } from './sfnt';

const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Name table records that say what the font is and what may be done with it. */
const NAMES = { copyright: 0, family: 1, subfamily: 2, trademark: 7, licence: 13, licenceUrl: 14 } as const;

export type FontNames = Partial<Record<keyof typeof NAMES, string>>;

export function fontNames(font: Font): FontNames {
    const name = table(font, 'name');
    if (!name) return {};
    const data = view(name);
    const strings = data.getUint16(4);
    const found = new Map<number, { rank: number; text: string }>();
    for (let i = 0; i < data.getUint16(2); i++) {
        const at = 6 + i * 12;
        const [platform, , language, id, length, offset] = [0, 2, 4, 6, 8, 10].map((n) => data.getUint16(at + n));
        // Windows and Unicode records are UTF-16; English is preferred, the Macintosh ones come last
        const wide = platform === 3 || platform === 0;
        const rank = platform === 3 && language === 0x409 ? 3 : wide ? 2 : 1;
        if (rank <= (found.get(id)?.rank ?? 0)) continue;
        const bytes = name.subarray(strings + offset, strings + offset + length);
        found.set(id, { rank, text: new TextDecoder(wide ? 'utf-16be' : 'macintosh').decode(bytes) });
    }
    return Object.fromEntries(
        Object.entries(NAMES).flatMap(([key, id]) => {
            const text = found.get(id)?.text.trim();
            return text ? [[key, text]] : [];
        }),
    );
}

export interface Embedding {
    label: string;
    warnings: string[];
}

/** What the OS/2 fsType bits of the font say about embedding and changing it. */
export function embedding(font: Font): Embedding {
    const os2 = table(font, 'OS/2');
    if (!os2 || os2.length < 10) return { label: 'Not stated', warnings: [] };
    const bits = view(os2).getUint16(8);
    const warnings: string[] = [];
    let label = 'Installable: embedding is allowed';
    // When a font sets several of these, the least restrictive one applies
    if (bits & 0x8) label = 'Editable embedding';
    else if (bits & 0x4) {
        label = 'Preview and print embedding only';
        warnings.push('The font allows embedding only in documents that are read or printed, not edited.');
    } else if (bits & 0x2) {
        label = 'Restricted licence';
        warnings.push('The font forbids embedding and modification without permission from its owner.');
    }
    if (bits & 0x100) warnings.push('The font forbids subsetting.');
    if (bits & 0x200) warnings.push('Only its bitmaps may be embedded.');
    return { label, warnings };
}

/** The characters a font has glyphs for, from the Unicode subtables of its cmap. */
export function codepoints(font: Font): number[] {
    const cmap = table(font, 'cmap');
    if (!cmap) return [];
    const data = view(cmap);
    const found = new Set<number>();
    for (let i = 0; i < data.getUint16(2); i++) {
        const platform = data.getUint16(4 + i * 8);
        const at = data.getUint32(8 + i * 8);
        if (platform !== 0 && platform !== 3) continue;
        const format = data.getUint16(at);
        if (format === 12) {
            for (let group = 0; group < data.getUint32(at + 12); group++) {
                const start = data.getUint32(at + 16 + group * 12);
                const end = Math.min(data.getUint32(at + 20 + group * 12), 0x10ffff);
                for (let code = start; code <= end; code++) found.add(code);
            }
        } else if (format === 4) {
            const segments = data.getUint16(at + 6) / 2;
            for (let s = 0; s < segments; s++) {
                const end = data.getUint16(at + 14 + s * 2);
                const start = data.getUint16(at + 16 + (segments + s) * 2);
                for (let code = start; code <= end && code < 0xffff; code++) found.add(code);
            }
        }
    }
    return [...found].sort((a, b) => a - b);
}
