const ORIENTATION_TAG = 0x0112;
const EXIF_HEADER = 0x45786966; // "Exif"

/** EXIF orientation (1-8) of a JPEG; 1 when absent or unreadable. */
export function readJpegOrientation(bytes: Uint8Array): number {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1;

    let offset = 2;
    while (offset + 4 <= view.byteLength) {
        const marker = view.getUint16(offset);
        // Image data starts here; EXIF always comes before it.
        if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return 1;
        const length = view.getUint16(offset + 2);
        if (marker === 0xffe1 && offset + 18 <= view.byteLength && view.getUint32(offset + 4) === EXIF_HEADER) {
            const tiff = offset + 10;
            const little = view.getUint16(tiff) === 0x4949;
            const directory = tiff + view.getUint32(tiff + 4, little);
            if (directory + 2 > view.byteLength) return 1;
            const entries = view.getUint16(directory, little);
            for (let i = 0; i < entries; i++) {
                const entry = directory + 2 + i * 12;
                if (entry + 12 > view.byteLength) return 1;
                if (view.getUint16(entry, little) !== ORIENTATION_TAG) continue;
                const value = view.getUint16(entry + 8, little);
                return value >= 1 && value <= 8 ? value : 1;
            }
            return 1;
        }
        offset += 2 + length;
    }
    return 1;
}
