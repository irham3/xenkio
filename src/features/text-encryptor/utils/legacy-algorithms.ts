export const LEGACY_ALGORITHMS = [
    'AES',
    'ChaCha20',
    'TripleDES',
    'DES',
    'Rabbit',
    'RC4',
    'RC4Drop',
] as const;

export type LegacyAlgorithm = (typeof LEGACY_ALGORITHMS)[number];
