import { readJpegOrientation } from '../../image-to-pdf/lib/jpeg-orientation';

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;

const startsWith = (data: Uint8Array, text: string) => [...text].every((char, i) => data[i] === char.charCodeAt(0));

/** What a segment holds when it must go; null when the image needs it. */
function droppedLabel(marker: number, data: Uint8Array): string | null {
    if (marker === 0xfe) return 'Comment';
    if (marker < 0xe0 || marker > 0xef) return null;
    if (marker === 0xe0) return startsWith(data, 'JFIF\0') ? null : 'Thumbnail';
    // The colour profile and Adobe's colour transform change how pixels look.
    if (marker === 0xee || (marker === 0xe2 && startsWith(data, 'ICC_PROFILE\0'))) return null;
    if (marker === 0xe1) return startsWith(data, 'Exif\0') ? 'EXIF' : 'XMP';
    if (marker === 0xed) return 'IPTC and Photoshop data';
    return 'Other app data';
}

/** An EXIF block holding nothing but the orientation, so a rotated photo stays upright. */
const orientationSegment = (orientation: number) =>
    new Uint8Array([
        0xff,
        0xe1,
        0x00,
        0x22,
        0x45,
        0x78,
        0x69,
        0x66,
        0x00,
        0x00,
        0x4d,
        0x4d,
        0x00,
        0x2a,
        0x00,
        0x00,
        0x00,
        0x08,
        0x00,
        0x01,
        0x01,
        0x12,
        0x00,
        0x03,
        0x00,
        0x00,
        0x00,
        0x01,
        0x00,
        orientation,
        0x00,
        0x00,
        0x00,
        0x00,
        0x00,
        0x00,
    ]);

/** Where the compressed pixel data starting at `from` ends: the next real marker. */
function endOfScan(bytes: Uint8Array, from: number): number {
    for (let i = from; i + 1 < bytes.length; i++) {
        const next = bytes[i + 1];
        if (bytes[i] === 0xff && next !== 0x00 && next !== 0xff && (next < 0xd0 || next > 0xd7)) return i;
    }
    return bytes.length;
}

export function stripJpeg(bytes: Uint8Array): { bytes: Uint8Array<ArrayBuffer>; removed: string[] } {
    const damaged = new Error('This JPEG is damaged or incomplete.');
    if (bytes[0] !== 0xff || bytes[1] !== SOI) throw damaged;

    const removed = new Set<string>();
    const kept: Uint8Array[] = [bytes.subarray(0, 2)];
    let offset = 2;
    let ended = false;

    while (!ended) {
        if (bytes[offset] !== 0xff) throw damaged;
        while (bytes[offset + 1] === 0xff) offset++;
        const marker = bytes[offset + 1];
        if (marker === undefined) throw damaged;

        if (marker === EOI || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
            kept.push(bytes.subarray(offset, offset + 2));
            offset += 2;
            ended = marker === EOI;
            continue;
        }

        const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
        const end = offset + 2 + length;
        if (!(length >= 2) || end > bytes.length) throw damaged;

        const data = bytes.subarray(offset + 4, end);
        const label = droppedLabel(marker, data);
        if (label) {
            removed.add(label);
        } else if (marker === 0xe0) {
            // JFIF may end with its own thumbnail, which can show what was cropped away.
            if (length > 16) removed.add('Thumbnail');
            const header = new Uint8Array(18);
            header.set(bytes.subarray(offset, offset + Math.min(16, 2 + length)));
            header[3] = 16;
            kept.push(header);
        } else {
            kept.push(bytes.subarray(offset, end));
        }
        offset = end;

        if (marker === SOS) {
            const next = endOfScan(bytes, offset);
            kept.push(bytes.subarray(offset, next));
            offset = next;
        }
    }

    // Phones append extra images (with their own EXIF) or video after the end marker.
    if (offset < bytes.length) removed.add('Data after the image');

    const orientation = readJpegOrientation(bytes);
    if (orientation !== 1) {
        const afterJfif = kept[1]?.[1] === 0xe0 ? 2 : 1;
        kept.splice(afterJfif, 0, orientationSegment(orientation));
    }

    const output = new Uint8Array(kept.reduce((total, part) => total + part.length, 0));
    let position = 0;
    for (const part of kept) {
        output.set(part, position);
        position += part.length;
    }
    return { bytes: output, removed: [...removed] };
}
