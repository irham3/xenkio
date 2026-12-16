/** Encodes multi-channel Float32 PCM samples into a 16-bit PCM WAV byte array. */
export function encodeWav(channels: Float32Array[], sampleRate: number): Uint8Array<ArrayBuffer> {
    const numCh = channels.length;
    const numFrames = channels[0]?.length ?? 0;
    const bytesPerSample = 2;
    const blockAlign = numCh * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = numFrames * blockAlign;
    const buf = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buf);

    const writeStr = (offset: number, str: string) => {
        for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bytesPerSample * 8, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < numFrames; i++) {
        for (let ch = 0; ch < numCh; ch++) {
            const clamped = Math.max(-1, Math.min(1, channels[ch][i]));
            view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
            offset += 2;
        }
    }
    return new Uint8Array(buf);
}

/** Parses a 16-bit PCM WAV byte array into Float32 channels. */
export function parseWav(bytes: Uint8Array): { channels: Float32Array[]; sampleRate: number } {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let pos = 12;
    let fmtChunk: { numChannels: number; sampleRate: number; bitsPerSample: number } | null = null;
    let dataOffset: number | null = null;
    let dataSize = 0;

    while (pos + 8 <= bytes.byteLength) {
        const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
        const size = view.getUint32(pos + 4, true);
        if (id === 'fmt ') {
            fmtChunk = {
                numChannels: view.getUint16(pos + 10, true),
                sampleRate: view.getUint32(pos + 12, true),
                bitsPerSample: view.getUint16(pos + 22, true),
            };
        } else if (id === 'data') {
            dataOffset = pos + 8;
            dataSize = size;
            break;
        }
        pos += 8 + size;
    }

    if (!fmtChunk || dataOffset === null) {
        throw new Error('WAV data chunk not found.');
    }

    const numCh = fmtChunk.numChannels;
    const numFrames = Math.floor(dataSize / (numCh * (fmtChunk.bitsPerSample / 8)));
    const channels: Float32Array[] = Array.from({ length: numCh }, () => new Float32Array(numFrames));

    let offset = dataOffset;
    for (let i = 0; i < numFrames; i++) {
        for (let ch = 0; ch < numCh; ch++) {
            channels[ch][i] = view.getInt16(offset, true) / 32768;
            offset += 2;
        }
    }
    return { channels, sampleRate: fmtChunk.sampleRate };
}

/** Blends original and separated speech channels according to strength (0-100%). */
export function mixChannels(
    originalChannels: Float32Array[],
    cleanChannels: Float32Array[],
    strengthPercent: number,
): Float32Array[] {
    const alpha = Math.max(0, Math.min(100, strengthPercent)) / 100;
    const numCh = cleanChannels.length;
    const numFrames = cleanChannels[0]?.length ?? 0;

    return Array.from({ length: numCh }, (_, ch) => {
        const clean = cleanChannels[ch];
        const orig = originalChannels[Math.min(ch, originalChannels.length - 1)];
        const mixed = new Float32Array(numFrames);
        for (let i = 0; i < numFrames; i++) {
            mixed[i] = alpha * clean[i] + (1 - alpha) * orig[i];
        }
        return mixed;
    });
}

/** Adds stems back together, for example everything but the voice. */
export function sumChannels(stems: Float32Array[][]): Float32Array[] {
    return stems[0].map((_, c) => {
        const sum = new Float32Array(stems[0][c].length);
        for (const stem of stems) for (let i = 0; i < sum.length; i++) sum[i] += stem[c][i];
        return sum;
    });
}
