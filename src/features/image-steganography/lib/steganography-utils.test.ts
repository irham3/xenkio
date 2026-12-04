import { describe, expect, it } from 'vitest';
import { capacityBytes, embedMessage, extractMessage } from './steganography-utils';

const opaque = (pixels: number) => new Uint8ClampedArray(pixels * 4).fill(255);

describe('steganography', () => {
    it('round-trips unicode text through the low bits', () => {
        const data = opaque(400);
        expect(embedMessage(data, 'halo dunia 🌏')).toBeNull();
        expect(extractMessage(data)).toEqual({ message: 'halo dunia 🌏' });
    });

    it('skips translucent pixels and reports capacity', () => {
        const data = opaque(400);
        for (let i = 3; i < 200 * 4; i += 4) data[i] = 128;
        expect(capacityBytes(data)).toBe(Math.floor((200 * 3 - 96) / 8));
        expect(embedMessage(data, 'x'.repeat(capacityBytes(data) + 1))).toMatch(/too long/);
        expect(embedMessage(data, 'ok')).toBeNull();
        expect(extractMessage(data).message).toBe('ok');
    });

    it('rejects an image without a message or with a tiny pixel count', () => {
        expect(extractMessage(opaque(400)).error).toMatch(/Invalid signature/);
        expect(extractMessage(opaque(10)).error).toMatch(/Invalid signature/);
        expect(capacityBytes(new Uint8ClampedArray(0))).toBe(0);
    });
});
