import type { ChecksumAlgorithm } from './types';

export const CHECKSUM_ALGORITHMS: { id: ChecksumAlgorithm; name: string; hexLength: number }[] = [
    { id: 'MD5', name: 'MD5', hexLength: 32 },
    { id: 'SHA1', name: 'SHA-1', hexLength: 40 },
    { id: 'SHA256', name: 'SHA-256', hexLength: 64 },
    { id: 'SHA512', name: 'SHA-512', hexLength: 128 },
    { id: 'CRC32', name: 'CRC32', hexLength: 8 },
];
