import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { wasm } from 'archive-wasm/src/wasm/libarchive.mjs';
import { createArchiveReader, safePath } from './archive-core';

// "hi\n" in a.txt, zipped with AES-256 and the password "secret".
const AES_ZIP =
    'UEsDBDMAAQBjAAAAIQAAAAAAHwAAAAMAAAAFAAsAYS50eHQBmQcAAgBBRQMAAKsyt4dhguvFvTuFjeWTdpSNJNngbsfs6B+fFslP02RQSwECPwMzAAEAYwAAACEAAAAAAB8AAAADAAAABQALAAAAAAAAACCApIEAAAAAYS50eHQBmQcAAgBBRQMAAFBLBQYAAAAAAQABAD4AAABNAAAAAAA=';

async function zipOf(files: Record<string, string>) {
    const zip = new JSZip();
    for (const [name, content] of Object.entries(files)) zip.file(name, content);
    return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

const text = (pieces: Uint8Array[]) => pieces.map((piece) => new TextDecoder().decode(piece)).join('');

describe('archive reader', () => {
    it('lists files and unpacks the chosen one, keeping non-ASCII names', async () => {
        const reader = createArchiveReader(wasm);
        const bytes = await zipOf({ 'a.txt': 'first', 'dir/é-中.txt': 'second' });

        const { files, locked } = reader.list(bytes);
        expect(files.map((file) => file.path)).toEqual(['a.txt', 'dir/é-中.txt']);
        expect(locked).toBe(false);

        const [entry] = reader.extract(bytes, '', new Set([files[1].index]));
        expect(text(entry.pieces)).toBe('second');
    });

    it('asks for the password and checks it', () => {
        const reader = createArchiveReader(wasm);
        const bytes = new Uint8Array(Buffer.from(AES_ZIP, 'base64'));

        expect(reader.list(bytes).locked).toBe(true);
        expect(() => reader.extract(bytes, 'wrong', null)).toThrow(/passphrase/i);
        expect(text(reader.extract(bytes, 'secret', null)[0].pieces)).toBe('hi\n');
    });

    it('stops at the entry and size limits', async () => {
        const bytes = await zipOf({ a: 'x'.repeat(40), b: 'x'.repeat(40) });

        expect(() => createArchiveReader(wasm, { entries: 1, bytes: 1000 }).list(bytes)).toThrow(/more than 1 entries/);
        expect(() => createArchiveReader(wasm, { entries: 10, bytes: 50 }).list(bytes)).toThrow(/unpacks to more/);
        expect(() => createArchiveReader(wasm, { entries: 10, bytes: 50 }).extract(bytes, '', null)).toThrow(
            /unpacks to more/,
        );
    });

    it('removes anything that could climb out of the output folder', () => {
        expect(safePath('../../etc/‮passwd')).toBe('etc/passwd');
    });
});
