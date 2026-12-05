import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
    archiveErrorMessage,
    decodeFileName,
    displayName,
    downloadNames,
    extractEntry,
    readArchive,
} from './zip-utils';

describe('decodeFileName', () => {
    it('reads UTF-8 names and falls back to code page 437', () => {
        expect(decodeFileName(new TextEncoder().encode('Résumé.txt'))).toBe('Résumé.txt');
        expect(decodeFileName(new Uint8Array([0x82, 0x2e, 0x74]))).toBe('é.t');
    });
});

describe('names', () => {
    it('strips bidi overrides that disguise extensions', () => {
        expect(displayName('doc‮txt.exe')).toBe('doctxt.exe');
    });

    it('flattens paths, drops traversal and keeps folders only to tell duplicates apart', () => {
        expect(downloadNames(['a/x.txt', 'b/X.txt', '../../etc/passwd', 'dir/', ''])).toEqual([
            'a_x.txt',
            'b_X.txt',
            'passwd',
            'dir',
            'file',
        ]);
    });
});

describe('archives', () => {
    it('lists folders first and extracts a file with its exact bytes', async () => {
        const zip = new JSZip().file('b.txt', 'héllo').file('dir/a.txt', 'x');
        const entries = await readArchive(await zip.generateAsync({ type: 'blob' }));
        expect(entries.map((entry) => entry.path)).toEqual(['dir/', 'b.txt', 'dir/a.txt']);
        const file = entries.find((entry) => entry.path === 'b.txt')!;
        expect(await (await extractEntry(file)).text()).toBe('héllo');
    });

    it('refuses an entry over the limit before reading it', async () => {
        const zip = new JSZip().file('big.bin', new Uint8Array(100));
        const [entry] = await readArchive(await zip.generateAsync({ type: 'blob' }));
        await expect(extractEntry(entry, 10)).rejects.toThrow(/too large/);
    });

    it('stops when an entry outgrows the size it declares', async () => {
        const zip = new JSZip().file('lie.bin', new Uint8Array(100));
        const [entry] = await readArchive(await zip.generateAsync({ type: 'blob' }));
        await expect(extractEntry({ ...entry, size: 10 })).rejects.toThrow(/larger than the archive declares/);
    });

    it('explains encrypted and corrupt archives', () => {
        expect(archiveErrorMessage(new Error('Encrypted zip are not supported'))).toMatch(/password/);
        expect(archiveErrorMessage(new Error("Can't find end of central directory"))).toMatch(/not a valid ZIP/);
    });
});
