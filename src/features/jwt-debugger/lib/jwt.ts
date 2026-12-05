import {
    base64url,
    compactVerify,
    decodeJwt,
    decodeProtectedHeader,
    importJWK,
    importPKCS8,
    importSPKI,
    importX509,
    SignJWT,
} from 'jose';

export const JWT_ALGORITHMS = [
    { id: 'HS256', label: 'HS256 (HMAC with SHA-256)' },
    { id: 'HS384', label: 'HS384 (HMAC with SHA-384)' },
    { id: 'HS512', label: 'HS512 (HMAC with SHA-512)' },
    { id: 'RS256', label: 'RS256 (RSA with SHA-256)' },
    { id: 'RS384', label: 'RS384 (RSA with SHA-384)' },
    { id: 'RS512', label: 'RS512 (RSA with SHA-512)' },
    { id: 'PS256', label: 'PS256 (RSA-PSS with SHA-256)' },
    { id: 'PS384', label: 'PS384 (RSA-PSS with SHA-384)' },
    { id: 'PS512', label: 'PS512 (RSA-PSS with SHA-512)' },
    { id: 'ES256', label: 'ES256 (ECDSA P-256)' },
    { id: 'ES384', label: 'ES384 (ECDSA P-384)' },
    { id: 'ES512', label: 'ES512 (ECDSA P-521)' },
    { id: 'EdDSA', label: 'EdDSA (Ed25519)' },
] as const;

export const usesSharedSecret = (algorithm: string) => algorithm.startsWith('HS');

export interface KeyInput {
    key: string;
    isBase64Secret: boolean;
}

async function loadKey(algorithm: string, { key, isBase64Secret }: KeyInput, purpose: 'sign' | 'verify') {
    const text = key.trim();
    if (usesSharedSecret(algorithm)) {
        // Verifying HMAC with a public key as the secret is the classic algorithm confusion attack.
        if (text.startsWith('-----BEGIN') || /"kty"\s*:\s*"(RSA|EC|OKP)"/.test(text)) {
            throw new Error(`The token uses ${algorithm}, which needs a shared secret, not a public or private key.`);
        }
        return isBase64Secret
            ? base64url.decode(text.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''))
            : new TextEncoder().encode(key);
    }
    if (text.startsWith('{')) return importJWK(JSON.parse(text), algorithm);
    if (purpose === 'sign') {
        if (!text.includes('BEGIN PRIVATE KEY'))
            throw new Error('Signing needs a PKCS#8 private key (PEM) or a private JWK.');
        return importPKCS8(text, algorithm);
    }
    if (text.includes('BEGIN CERTIFICATE')) return importX509(text, algorithm);
    if (!text.includes('BEGIN PUBLIC KEY'))
        throw new Error('Verification needs a public key (PEM), certificate or public JWK.');
    return importSPKI(text, algorithm);
}

export const normalizeToken = (token: string) =>
    token
        .trim()
        .replace(/^Bearer\s+/i, '')
        .replace(/\s+/g, '');

export const decodeToken = (token: string) => ({
    header: decodeProtectedHeader(token),
    payload: decodeJwt(token),
});

/** Checks the signature only; expiry is reported separately by describeTiming. */
export async function verifySignature(token: string, input: KeyInput): Promise<void> {
    const { alg } = decodeProtectedHeader(token);
    if (!alg || alg === 'none') throw new Error('The token is not signed.');
    await compactVerify(token, await loadKey(alg, input, 'verify'), { algorithms: [alg] });
}

export async function signToken(payload: string, algorithm: string, input: KeyInput): Promise<string> {
    const claims: unknown = JSON.parse(payload);
    if (typeof claims !== 'object' || claims === null || Array.isArray(claims)) {
        throw new Error('The payload must be a JSON object.');
    }
    return new SignJWT({ ...claims })
        .setProtectedHeader({ alg: algorithm, typ: 'JWT' })
        .sign(await loadKey(algorithm, input, 'sign'));
}

const formatDate = (seconds: number) => {
    const date = new Date(seconds * 1000);
    return Number.isNaN(date.getTime()) ? String(seconds) : date.toUTCString();
};

export function describeTiming(
    claims: { exp?: unknown; nbf?: unknown },
    now = Date.now() / 1000,
): { isActive: boolean; message: string } | null {
    if (typeof claims.exp === 'number' && claims.exp <= now) {
        return { isActive: false, message: `Expired on ${formatDate(claims.exp)}` };
    }
    if (typeof claims.nbf === 'number' && claims.nbf > now) {
        return { isActive: false, message: `Not valid before ${formatDate(claims.nbf)}` };
    }
    return typeof claims.exp === 'number' ? { isActive: true, message: `Expires on ${formatDate(claims.exp)}` } : null;
}
