import { createCRC32, createMD5, createSHA1, createSHA256, createSHA512 } from 'hash-wasm';
import { CHECKSUM_ALGORITHMS } from '../constants';
import type { ChecksumAlgorithm, Checksums } from '../types';

// Reading in slices keeps memory flat for any file size.
const CHUNK_SIZE = 4 * 1024 * 1024;

export async function computeChecksums(
    file: Blob,
    signal: AbortSignal,
    onProgress: (percent: number) => void,
): Promise<Checksums> {
    const [md5, sha1, sha256, sha512, crc32] = await Promise.all([
        createMD5(),
        createSHA1(),
        createSHA256(),
        createSHA512(),
        createCRC32(),
    ]);
    const hashers = [md5, sha1, sha256, sha512, crc32];
    for (const hasher of hashers) hasher.init();

    for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
        signal.throwIfAborted();
        const chunk = new Uint8Array(await file.slice(offset, offset + CHUNK_SIZE).arrayBuffer());
        for (const hasher of hashers) hasher.update(chunk);
        onProgress(Math.round((Math.min(offset + CHUNK_SIZE, file.size) / file.size) * 100));
    }
    signal.throwIfAborted();

    return {
        MD5: md5.digest('hex'),
        SHA1: sha1.digest('hex'),
        SHA256: sha256.digest('hex'),
        SHA512: sha512.digest('hex'),
        CRC32: crc32.digest('hex'),
    };
}

/** Pulls every checksum-shaped value out of pasted text: bare hashes, sha256sum or BSD lines, spaced bytes. */
export function findHashCandidates(input: string): string[] {
    const lengths = new Set(CHECKSUM_ALGORITHMS.map((a) => a.hexLength));
    const compact = input.replace(/[\s:]/g, '');
    const tokens = /^[0-9a-f]+$/i.test(compact) && lengths.has(compact.length)
        ? [compact]
        : input.split(/[^0-9a-z]+/i).filter((t) => /^[0-9a-f]+$/i.test(t) && lengths.has(t.length));
    return tokens.map((t) => t.toLowerCase());
}

export type Verification =
    | { status: 'match'; algorithm: ChecksumAlgorithm }
    | { status: 'mismatch'; algorithm: ChecksumAlgorithm }
    | { status: 'unrecognized' };

export function verifyChecksum(expected: string, checksums: Checksums): Verification {
    // Longest first, so a short hex word in a file name never wins over the real hash.
    const candidates = findHashCandidates(expected).sort((a, b) => b.length - a.length);
    for (const candidate of candidates) {
        const found = CHECKSUM_ALGORITHMS.find((a) => checksums[a.id] === candidate);
        if (found) return { status: 'match', algorithm: found.id };
    }
    const closest = CHECKSUM_ALGORITHMS.find((a) => a.hexLength === candidates[0]?.length);
    return closest ? { status: 'mismatch', algorithm: closest.id } : { status: 'unrecognized' };
}

export function formatFileSize(bytes: number): string {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${parseFloat((bytes / 1024 ** i).toFixed(2))} ${units[i]}`;
}
