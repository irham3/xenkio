import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { decodeBase64, encodeBlob, encodeBytes, processBase64 } from './base64-utils';

describe('base64-encoder', () => {
    it('behaves as specified', () => {
        const text = 'héllo 👋 ?>~'.repeat(10_000);
        const encoded = processBase64({ mode: 'encode', input: text, urlSafe: false }).output;
        assert.equal(encoded, Buffer.from(text).toString('base64'));
        const urlSafe = processBase64({ mode: 'encode', input: text, urlSafe: true }).output;
        assert.equal(urlSafe, Buffer.from(text).toString('base64url'));
        for (const input of [
            encoded,
            urlSafe,
            `data:text/plain;base64,${encoded}`,
            encoded.replace(/(.{76})/g, '$1\n'),
        ]) {
            assert.equal(processBase64({ mode: 'decode', input, urlSafe: false }).output, text);
        }
        assert.ok(processBase64({ mode: 'decode', input: '@@@', urlSafe: false }).error);
        const binary = processBase64({
            mode: 'decode',
            input: encodeBytes(new Uint8Array([255, 0, 254]), false),
            urlSafe: false,
        });
        assert.ok(binary.error);
        assert.deepEqual([...(binary.file?.bytes ?? [])], [255, 0, 254]);
        assert.equal(decodeBase64('data:image/png;base64,AA==').mimeType, 'image/png');
        assert.equal(decodeBase64('data:text/plain;charset=utf-8;base64,AA==').mimeType, 'text/plain');
        // RFC 4648 section 10 vectors.
        for (const [plain, b64] of [
            ['', ''],
            ['f', 'Zg=='],
            ['fo', 'Zm8='],
            ['foo', 'Zm9v'],
            ['foob', 'Zm9vYg=='],
            ['fooba', 'Zm9vYmE='],
            ['foobar', 'Zm9vYmFy'],
        ]) {
            assert.equal(processBase64({ mode: 'encode', input: plain, urlSafe: false }).output, b64);
            assert.equal(decodeBase64(b64).bytes.length, plain.length);
        }
        // A long "data:" paste with no comma used to backtrack for minutes.
        const started = Date.now();
        assert.ok(processBase64({ mode: 'decode', input: `data:${'a'.repeat(200_000)}`, urlSafe: false }).error);
        assert.ok(Date.now() - started < 1000);
    });
});

describe('encodeBlob', () => {
    it('matches encoding the whole file at once, across chunks and a padded tail', async () => {
        const bytes = Uint8Array.from({ length: 100 }, (_, i) => (i * 37) % 256);
        assert.equal(await (await encodeBlob(new Blob([bytes]), false, 12)).text(), encodeBytes(bytes, false));
        assert.equal(await (await encodeBlob(new Blob([bytes]), true, 12)).text(), encodeBytes(bytes, true));
    });
});
