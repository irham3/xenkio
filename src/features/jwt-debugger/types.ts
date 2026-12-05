export type JwtMode = 'encode' | 'decode';

export interface JwtOptions {
    mode: JwtMode;
    token: string;
    secret: string;
    isBase64Secret: boolean;
    payload: string;
    algorithm: string;
}

export interface JwtResult {
    decodedHeader: Record<string, unknown> | null;
    decodedPayload: Record<string, unknown> | null;
    encodedToken: string;
    isVerified: boolean | null;
    verificationError: string | null;
    timing: { isActive: boolean; message: string } | null;
    error: string | null;
}

export const createDefaultPayload = (now = Math.floor(Date.now() / 1000)) => {
    return JSON.stringify(
        {
            sub: '1234567890',
            name: 'John Doe',
            role: 'admin',
            iss: 'https://your-domain.com',
            aud: 'https://api.your-domain.com',
            iat: now,
            exp: now + 3600,
        },
        null,
        2,
    );
};

export const DEFAULT_TOKEN =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwicm9sZSI6ImFkbWluIiwiaXNzIjoiaHR0cHM6Ly95b3VyLWRvbWFpbi5jb20iLCJhdWQiOiJodHRwczovL2FwaS55b3VyLWRvbWFpbi5jb20iLCJpYXQiOjE3MDQwNjcyMDAsImV4cCI6MTcwNDA3MDgwMH0.R_Z78gOc3S0n3khnr5R-G6dlKuGPGuUiVgi9Ek8Hc00';

export const STANDARD_CLAIMS: Record<string, string> = {
    iss: 'Issuer: Identifies the principal that issued the JWT.',
    sub: 'Subject: Identifies the principal that is the subject of the JWT.',
    aud: 'Audience: Identifies the recipients that the JWT is intended for.',
    exp: 'Expiration Time: Identifies the expiration time on or after which the JWT must not be accepted.',
    nbf: 'Not Before: Identifies the time before which the JWT must not be accepted.',
    iat: 'Issued At: Identifies the time at which the JWT was issued.',
    jti: 'JWT ID: Provides a unique identifier for the JWT.',
};
