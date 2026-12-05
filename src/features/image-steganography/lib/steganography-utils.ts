export interface SteganographyResult {
    blob?: Blob; // For encoding (always PNG)
    message?: string; // For decoding
    error?: string;
}

const MAGIC_SIGNATURE = 'XNK_STEG'; // 8 ASCII bytes
const HEADER_BITS = (MAGIC_SIGNATURE.length + 4) * 8; // signature + 32-bit byte length

async function loadPixels(
    file: File,
): Promise<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; imageData: ImageData }> {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('Could not get canvas context');
        ctx.drawImage(img, 0, 0);
        return { canvas, ctx, imageData: ctx.getImageData(0, 0, canvas.width, canvas.height) };
    } finally {
        URL.revokeObjectURL(url);
    }
}

/**
 * Number of R, G, B bytes that can carry data. Canvas stores pixels premultiplied,
 * so any pixel with alpha < 255 does not round-trip its exact RGB values and is skipped.
 */
function countSlots(data: Uint8ClampedArray): number {
    let n = 0;
    for (let i = 3; i < data.length; i += 4) {
        if (data[i] === 255) n += 3;
    }
    return n;
}

/** Calls fn with the byte index of each usable channel, in order, for the first `count` slots. */
function forEachSlot(data: Uint8ClampedArray, count: number, fn: (byteIndex: number, slot: number) => void) {
    let slot = 0;
    for (let i = 0; i < data.length && slot < count; i += 4) {
        if (data[i + 3] !== 255) continue;
        for (let c = 0; c < 3 && slot < count; c++) fn(i + c, slot++);
    }
}

/** Maximum message size in UTF-8 bytes this image can carry. */
export function capacityBytes(data: Uint8ClampedArray): number {
    return Math.max(0, Math.floor((countSlots(data) - HEADER_BITS) / 8));
}

export async function getCapacity(file: File): Promise<number> {
    const { imageData } = await loadPixels(file);
    return capacityBytes(imageData.data);
}

/** Writes the message into the low bits of `data`. Returns an error text when it does not fit. */
export function embedMessage(data: Uint8ClampedArray, message: string): string | null {
    const payload = new TextEncoder().encode(message);
    const length = new Uint8Array(4);
    new DataView(length.buffer).setUint32(0, payload.length);

    const bytes = new Uint8Array([...new TextEncoder().encode(MAGIC_SIGNATURE), ...length, ...payload]);
    const bitCount = bytes.length * 8;
    if (bitCount > countSlots(data)) {
        return `Message too long. This image holds up to ${capacityBytes(data)} bytes.`;
    }

    // Most significant bit first
    forEachSlot(data, bitCount, (idx, i) => {
        const bit = (bytes[i >> 3] >> (7 - (i & 7))) & 1;
        data[idx] = (data[idx] & 0xfe) | bit;
    });
    return null;
}

/** Reads a message written by embedMessage, or says why there is none. */
export function extractMessage(data: Uint8ClampedArray): SteganographyResult {
    const slots = countSlots(data);

    const readBytes = (byteCount: number): Uint8Array => {
        const out = new Uint8Array(byteCount);
        forEachSlot(data, byteCount * 8, (idx, i) => {
            out[i >> 3] = (out[i >> 3] << 1) | (data[idx] & 1);
        });
        return out;
    };

    if (slots < HEADER_BITS) {
        return { error: 'No hidden message found (Invalid signature).' };
    }
    const header = readBytes(MAGIC_SIGNATURE.length + 4);
    const signature = new TextDecoder().decode(header.subarray(0, MAGIC_SIGNATURE.length));
    if (signature !== MAGIC_SIGNATURE) {
        return { error: 'No hidden message found (Invalid signature).' };
    }

    const msgLength = new DataView(header.buffer).getUint32(MAGIC_SIGNATURE.length);
    if (msgLength === 0 || HEADER_BITS + msgLength * 8 > slots) {
        return { error: 'Invalid message length detected.' };
    }

    try {
        const message = new TextDecoder('utf-8', { fatal: true }).decode(
            readBytes(MAGIC_SIGNATURE.length + 4 + msgLength).subarray(MAGIC_SIGNATURE.length + 4),
        );
        return { message };
    } catch {
        return { error: 'Failed to decode message.' };
    }
}

export async function encodeMessage(imageFile: File, message: string): Promise<SteganographyResult> {
    try {
        const { canvas, ctx, imageData } = await loadPixels(imageFile);
        const error = embedMessage(imageData.data, message);
        if (error) return { error };

        ctx.putImageData(imageData, 0, 0);
        // Must be PNG to stay lossless
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        return blob ? { blob } : { error: 'Failed to encode message.' };
    } catch {
        return { error: 'Failed to load image.' };
    }
}

export async function decodeMessage(imageFile: File): Promise<SteganographyResult> {
    try {
        const { imageData } = await loadPixels(imageFile);
        return extractMessage(imageData.data);
    } catch {
        return { error: 'Failed to decode message.' };
    }
}
