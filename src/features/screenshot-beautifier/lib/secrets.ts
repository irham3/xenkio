import { matchPreset, type PresetId, type TextMatch } from '@/features/redact-pdf/lib/patterns';
import type { SecretKind } from '../types';

export interface SecretMatch extends TextMatch {
    kind: SecretKind;
}

const OCTET = String.raw`(?:25[0-5]|2[0-4]\d|1?\d?\d)`;
const IPV4 = new RegExp(String.raw`(?<![\d.])(?:${OCTET}\.){3}${OCTET}(?![\d]|\.\d)`, 'g');
/** Eight groups, or a shortened form with "::". Clock times have neither. */
const IPV6 =
    /(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,6}:(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,5})?)(?![\w:])/gi;

/** Keys with a known prefix, then JSON web tokens. */
const KNOWN_KEYS = [
    /\bsk-[A-Za-z0-9_-]{16,}/g,
    /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}/g,
    /\bgh[pousr]_[A-Za-z0-9]{16,}/g,
    /\bgithub_pat_[A-Za-z0-9_]{20,}/g,
    /\bglpat-[A-Za-z0-9_-]{16,}/g,
    /\bxox[abprs]-[A-Za-z0-9-]{10,}/g,
    /\b(?:AKIA|ASIA)[A-Z0-9]{12,}/g,
    /\bAIza[A-Za-z0-9_-]{20,}/g,
    /\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{4,}(?:\.[A-Za-z0-9_-]*)?/g,
];

/** `password = hunter2`: only the value is covered. */
const ASSIGNED =
    /(?:password|passwd|pwd|secret|token|api[_ -]?key|access[_ -]?key|authorization|bearer)["']?\s*(?:[:=]\s*|\s(?=\S{12}))["']?(?:bearer\s+)?([^\s"',;]{6,})/gi;

const LONG_RUN = /(?<![A-Za-z0-9_+/=-])[A-Za-z0-9_+/=-]{24,}(?![A-Za-z0-9_+/=-])/g;

/** A random string mixes letters and digits and has a long unbroken stretch; a slug or a path does not. */
function looksRandom(text: string): boolean {
    return (
        (text.match(/\d/g)?.length ?? 0) >= 2 &&
        (text.match(/[a-z]/gi)?.length ?? 0) >= 2 &&
        text.split(/[-_/+=]/).some((part) => part.length >= 12)
    );
}

function all(text: string, pattern: RegExp, kind: SecretKind, accept: (match: string) => boolean = () => true) {
    const found: SecretMatch[] = [];
    for (const m of text.matchAll(pattern)) {
        const value = m[1] ?? m[0];
        if (!accept(value)) continue;
        const start = m.index + m[0].lastIndexOf(value);
        found.push({ kind, start, end: start + value.length, text: value });
    }
    return found;
}

/** Everything in one line worth hiding, left to right, without overlaps. */
export function findSecrets(line: string): SecretMatch[] {
    const preset = (id: PresetId, kind: SecretKind) => matchPreset(line, id).map((m) => ({ ...m, kind }));
    // The order settles overlaps: an address is not also a token, nor a card number a phone number.
    const candidates: SecretMatch[] = [
        ...preset('email', 'email'),
        ...preset('iban', 'iban'),
        ...preset('card', 'card'),
        ...preset('nik', 'id'),
        ...preset('npwp', 'id'),
        ...KNOWN_KEYS.flatMap((pattern) => all(line, pattern, 'secret')),
        // A value that is only a word is more likely prose ("password: required").
        ...all(line, ASSIGNED, 'secret', (value) => /[^A-Za-z]/.test(value.replace(/[.,:;!?)]+$/, ''))),
        ...all(line, IPV4, 'ip'),
        ...all(line, IPV6, 'ip'),
        ...all(line, LONG_RUN, 'secret', looksRandom),
        ...preset('phone', 'phone'),
    ];
    const kept: SecretMatch[] = [];
    for (const match of candidates) {
        if (kept.every((other) => match.end <= other.start || match.start >= other.end)) kept.push(match);
    }
    return kept.sort((a, b) => a.start - b.start);
}
