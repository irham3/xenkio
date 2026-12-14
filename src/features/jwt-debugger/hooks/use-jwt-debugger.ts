'use client';

import { useState, useCallback, useEffect } from 'react';
import { JwtOptions, JwtResult, createDefaultPayload } from '../types';
import { decodeToken, describeTiming, normalizeToken, signToken, verifySignature } from '../lib/jwt';

// Fixed timestamp for the first render, to avoid a hydration mismatch.
const INITIAL_PAYLOAD = createDefaultPayload(1704067200);

const EMPTY_RESULT: JwtResult = {
    decodedHeader: null,
    decodedPayload: null,
    encodedToken: '',
    isVerified: null,
    verificationError: null,
    timing: null,
    error: null,
};

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

async function decode({ token, secret, isBase64Secret }: JwtOptions): Promise<JwtResult> {
    const compact = normalizeToken(token);
    if (!compact) return EMPTY_RESULT;

    let decoded: ReturnType<typeof decodeToken>;
    try {
        decoded = decodeToken(compact);
    } catch {
        return {
            ...EMPTY_RESULT,
            isVerified: false,
            verificationError: 'Invalid JWT format',
            error: 'Invalid JWT format',
        };
    }

    const result: JwtResult = {
        ...EMPTY_RESULT,
        decodedHeader: { ...decoded.header },
        decodedPayload: { ...decoded.payload },
        timing: describeTiming(decoded.payload),
    };
    // Plain HTTP has no WebCrypto: the token is unchecked, not invalid.
    if (!secret || !globalThis.crypto.subtle) return result;

    try {
        await verifySignature(compact, { key: secret, isBase64Secret });
        return { ...result, isVerified: true };
    } catch (error) {
        return { ...result, isVerified: false, verificationError: messageOf(error, 'Signature verification failed') };
    }
}

async function encode({ payload, algorithm, secret, isBase64Secret }: JwtOptions): Promise<JwtResult> {
    try {
        const encodedToken = await signToken(payload, algorithm, { key: secret, isBase64Secret });
        return { ...EMPTY_RESULT, encodedToken, isVerified: true };
    } catch (error) {
        return { ...EMPTY_RESULT, error: messageOf(error, 'Encoding failed') };
    }
}

export function useJwtDebugger() {
    const [options, setOptions] = useState<JwtOptions>({
        mode: 'encode',
        token: '',
        secret: 'your-256-bit-secret',
        isBase64Secret: false,
        payload: INITIAL_PAYLOAD,
        algorithm: 'HS256',
    });
    const [result, setResult] = useState<JwtResult>(EMPTY_RESULT);

    const updateOption = useCallback(<K extends keyof JwtOptions>(key: K, value: JwtOptions[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
    }, []);

    // Once mounted, move the untouched sample payload to the current time so it is not expired.
    useEffect(() => {
        const timer = setTimeout(() => {
            setOptions((prev) =>
                prev.payload === INITIAL_PAYLOAD ? { ...prev, payload: createDefaultPayload() } : prev,
            );
        }, 0);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        let stale = false;
        (options.mode === 'decode' ? decode(options) : encode(options)).then((next) => {
            if (!stale) setResult(next);
        });
        return () => {
            stale = true;
        };
    }, [options]);

    return { options, result, updateOption };
}
