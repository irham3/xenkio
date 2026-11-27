export const TOTP_ALGORITHMS = ['SHA1', 'SHA256', 'SHA512'] as const;
export type TotpAlgorithm = (typeof TOTP_ALGORITHMS)[number];

export const TOTP_DIGITS = [6, 7, 8] as const;
export type TotpDigits = (typeof TOTP_DIGITS)[number];

export const MAX_PERIOD_SECONDS = 3600;

export interface TotpAccount {
    id: string;
    name: string;
    issuer: string;
    secret: string;
    algorithm: TotpAlgorithm;
    digits: TotpDigits;
    period: number;
}

export type AccountForm = Omit<TotpAccount, 'id'>;
