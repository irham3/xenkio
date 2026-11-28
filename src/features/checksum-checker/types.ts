export type ChecksumAlgorithm = 'MD5' | 'SHA1' | 'SHA256' | 'SHA512' | 'CRC32';

export type Checksums = Record<ChecksumAlgorithm, string>;
