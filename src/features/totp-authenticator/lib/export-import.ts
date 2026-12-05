import type { AccountForm, TotpAccount } from '../types';
import { getSecretError, isTotpAlgorithm, isTotpDigits, isTotpPeriod, normalizeSecret } from './totp';

function buildUri(account: TotpAccount): string {
    const name = encodeURIComponent(account.name);
    // A leading ":" keeps a colon inside the name from being read as the issuer separator.
    const label = account.issuer || account.name.includes(':') ? `${encodeURIComponent(account.issuer)}:${name}` : name;
    // encodeURIComponent, not URLSearchParams: authenticator apps read "+" literally.
    const params = [
        ['secret', account.secret],
        ['issuer', account.issuer],
        ['algorithm', account.algorithm],
        ['digits', String(account.digits)],
        ['period', String(account.period)],
    ]
        .filter(([, value]) => value)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join('&');
    return `otpauth://totp/${label}?${params}`;
}

export function exportAccountsToText(accounts: TotpAccount[]): string {
    return accounts.map(buildUri).join('\n');
}

/**
 * Parses an otpauth URI, throwing a readable error instead of guessing at unsupported settings.
 * Split by hand because older browsers do not parse the host of non-web URL schemes.
 */
export function parseOtpauthUri(uri: string): AccountForm {
    const trimmed = uri.trim();
    if (/^otpauth-migration:/i.test(trimmed)) {
        throw new Error(
            'Google Authenticator transfer codes are not supported. Use the setup QR code from each service.',
        );
    }
    const match = /^otpauth:\/\/([^/?#]+)\/([^?#]*)(?:\?([^#]*))?/i.exec(trimmed);
    if (!match) throw new Error('Not a valid otpauth:// URI');
    const [, type, rawLabel, query = ''] = match;
    if (type.toLowerCase() !== 'totp') throw new Error('Only time-based (TOTP) codes are supported');

    const params = new URLSearchParams(query);
    const secret = normalizeSecret(params.get('secret') ?? '');
    const secretError = getSecretError(secret);
    if (secretError) throw new Error(secretError);

    const algorithm = (params.get('algorithm') ?? 'SHA1').toUpperCase();
    const digits = Number(params.get('digits') ?? 6);
    const period = Number(params.get('period') ?? 30);
    if (!isTotpAlgorithm(algorithm)) throw new Error(`Unsupported algorithm: ${algorithm}`);
    if (!isTotpDigits(digits)) throw new Error('Unsupported number of digits');
    if (!isTotpPeriod(period)) throw new Error('Unsupported period');

    const label = decodeURIComponent(rawLabel);
    const issuerParam = params.get('issuer') ?? '';
    const separator = issuerParam && label.startsWith(`${issuerParam}:`) ? issuerParam.length : label.indexOf(':');
    const name = label.slice(separator + 1).trim();
    const issuer = issuerParam || label.slice(0, Math.max(separator, 0)).trim();

    return { name, issuer, secret, algorithm, digits, period };
}

export function importAccountsFromText(text: string): { accounts: AccountForm[]; rejected: number } {
    const accounts: AccountForm[] = [];
    let rejected = 0;
    for (const line of text.split(/\r\n|\r|\n/)) {
        if (!/^\s*otpauth/i.test(line)) continue;
        try {
            accounts.push(parseOtpauthUri(line));
        } catch {
            rejected++;
        }
    }
    return { accounts, rejected };
}

/** Identity used to skip duplicates on import. */
export function accountKey(account: AccountForm): string {
    const { name, issuer, secret, algorithm, digits, period } = account;
    return JSON.stringify([name, issuer, normalizeSecret(secret), algorithm, digits, period]);
}
