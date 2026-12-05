import {
    createMD5,
    createRIPEMD160,
    createSHA1,
    createSHA224,
    createSHA256,
    createSHA3,
    createSHA384,
    createSHA512,
} from 'hash-wasm';

export const DIGESTS = {
    MD5: createMD5,
    SHA1: createSHA1,
    SHA224: createSHA224,
    SHA256: createSHA256,
    SHA384: createSHA384,
    SHA512: createSHA512,
    SHA3_256: () => createSHA3(256),
    RIPEMD160: createRIPEMD160,
};

export type DigestAlgorithm = keyof typeof DIGESTS;

export const isDigestAlgorithm = (value: string): value is DigestAlgorithm => Object.hasOwn(DIGESTS, value);

/** Comparison whose running time does not depend on where the strings differ. */
export const constantTimeEqual = (a: string, b: string): boolean => {
    let difference = a.length ^ b.length;
    for (let i = 0; i < a.length; i++) {
        difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return difference === 0;
};
