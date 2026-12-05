import { argon2id, argon2Verify, bcrypt, bcryptVerify } from 'hash-wasm';
import { HashOptions, HashResult, HashAlgorithm } from '../types';
import { constantTimeEqual, DIGESTS, isDigestAlgorithm } from './digests';
import { DEFAULT_OPTIONS, LIMITS } from '../constants';

const BCRYPT_MAX_BYTES = 72;
const ARGON2_MIN_SALT_BYTES = 8;

const clamp = (value: number | undefined, fallback: number, [min, max]: readonly [number, number]) =>
    Math.min(max, Math.max(min, Number.isFinite(value) ? Math.trunc(value ?? fallback) : fallback));

async function computeHash({ algorithm, text, salt = '', ...options }: HashOptions): Promise<string> {
    if (isDigestAlgorithm(algorithm)) {
        // An optional salt is prepended to the text before hashing.
        const hasher = await DIGESTS[algorithm]();
        return hasher
            .init()
            .update(salt + text)
            .digest('hex');
    }

    if (algorithm === 'BCRYPT') {
        if (new TextEncoder().encode(text).length > BCRYPT_MAX_BYTES) {
            throw new Error('bcrypt only reads the first 72 bytes. Use a shorter input or Argon2id.');
        }
        return bcrypt({
            password: text,
            salt: crypto.getRandomValues(new Uint8Array(16)),
            costFactor: clamp(options.cost, DEFAULT_OPTIONS.bcryptCost, LIMITS.bcryptCost),
            outputType: 'encoded',
        });
    }

    const saltBytes = salt ? new TextEncoder().encode(salt) : crypto.getRandomValues(new Uint8Array(16));
    if (saltBytes.length < ARGON2_MIN_SALT_BYTES) {
        throw new Error('Argon2 needs a salt of at least 8 bytes. Leave it empty for a random one.');
    }
    return argon2id({
        password: text,
        salt: saltBytes,
        parallelism: options.parallelism || DEFAULT_OPTIONS.argonParallelism,
        iterations: clamp(options.iterations, DEFAULT_OPTIONS.argonIterations, LIMITS.argonIterations),
        memorySize: clamp(options.memory, DEFAULT_OPTIONS.argonMemory, LIMITS.argonMemory),
        hashLength: options.hashLength || DEFAULT_OPTIONS.argonHashLength,
        outputType: 'encoded', // Return the full encoded string ($argon2id$...)
    });
}

export async function generateHash(options: HashOptions): Promise<HashResult> {
    const startTime = performance.now();
    try {
        const hash = await computeHash(options);
        return { hash, algorithm: options.algorithm, executionTime: performance.now() - startTime };
    } catch (err) {
        return {
            hash: '',
            algorithm: options.algorithm,
            executionTime: performance.now() - startTime,
            error: err instanceof Error ? err.message : 'Unknown error',
        };
    }
}

/** The algorithm a self-describing hash string was made with, if it says so. */
export function detectAlgorithm(hash: string): HashAlgorithm | null {
    const value = hash.trim();
    if (/^\$2[aby]\$/.test(value)) return 'BCRYPT';
    return value.startsWith('$argon2') ? 'ARGON2' : null;
}

/** Rejects when the target is not a readable bcrypt or Argon2 hash. */
export async function verifyHash(text: string, hashToVerify: string, algorithm: HashAlgorithm): Promise<boolean> {
    const target = hashToVerify.trim();

    if (algorithm === 'BCRYPT') {
        // Match standard bcrypt, which ignores everything after the first 72 bytes.
        const password = new TextEncoder().encode(text).slice(0, BCRYPT_MAX_BYTES);
        return bcryptVerify({ password, hash: target });
    }
    if (algorithm === 'ARGON2') {
        return argon2Verify({ password: text, hash: target });
    }
    return constantTimeEqual(await computeHash({ algorithm, text }), target.toLowerCase());
}
