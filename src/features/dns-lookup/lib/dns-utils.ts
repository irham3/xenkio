import type { DnsRecordType, DnsRecord, DnsResponse } from '../types';

const DOH_URL = 'https://cloudflare-dns.com/dns-query';
const REQUEST_TIMEOUT_MS = 10_000;
const LABEL_REGEX = /^[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?$/;

export const DNS_RECORD_TYPES: DnsRecordType[] = ['A', 'AAAA', 'MX', 'TXT', 'CNAME', 'NS', 'SOA', 'PTR'];

const TYPE_NAME_MAP: Record<number, string> = {
    1: 'A',
    2: 'NS',
    5: 'CNAME',
    6: 'SOA',
    12: 'PTR',
    15: 'MX',
    16: 'TXT',
    28: 'AAAA',
    39: 'DNAME',
};

export function getTypeName(typeNumber: number): string {
    return TYPE_NAME_MAP[typeNumber] ?? `TYPE${typeNumber}`;
}

function getDnsStatusMessage(status: number): string {
    const messages: Record<number, string> = {
        1: 'Format error (FORMERR).',
        2: 'Server failure (SERVFAIL). The domain’s name servers or DNSSEC setup may be broken.',
        3: 'This name does not exist (NXDOMAIN).',
        4: 'Query type not implemented (NOTIMP).',
        5: 'Query refused (REFUSED).',
    };
    return messages[status] ?? `DNS error code ${status}.`;
}

export function formatTtl(ttl: number): string {
    if (ttl < 60) return `${ttl}s`;
    if (ttl < 3600) return `${Math.floor(ttl / 60)}m`;
    if (ttl < 86400) return `${Math.floor(ttl / 3600)}h`;
    return `${Math.floor(ttl / 86400)}d`;
}

/** TXT data arrives as quoted chunks of up to 255 bytes; the record value is their concatenation. */
export function joinTxtChunks(data: string): string {
    if (!data.startsWith('"')) return data;
    const chunks = data.match(/"(?:\\.|[^"\\])*"/g);
    if (!chunks) return data;
    return chunks.map((chunk) => chunk.slice(1, -1).replace(/\\(["\\])/g, '$1')).join('');
}

function parseHostname(host: string): string | null {
    try {
        return new URL(`http://${host}`).hostname;
    } catch {
        return null;
    }
}

function isIpv4(value: string): boolean {
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(value) && value.split('.').every((part) => Number(part) <= 255);
}

function ipv6ToReverseName(address: string): string | null {
    const compressed = parseHostname(`[${address}]`)?.slice(1, -1);
    if (!compressed) return null;
    const [head, tail] = compressed.split('::').map((part) => (part ? part.split(':') : []));
    const groups = tail
        ? [...head, ...Array<string>(8 - head.length - tail.length).fill('0'), ...tail]
        : head;
    const nibbles = groups.map((group) => group.padStart(4, '0')).join('');
    return `${[...nibbles].reverse().join('.')}.ip6.arpa`;
}

/** Turns user input (domain, IDN, URL or IP) into the name to query. Throws with a readable reason. */
export function toQueryName(input: string, type: DnsRecordType): string {
    const authority = input
        .trim()
        .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
        .split(/[/?#]/)[0]
        .replace(/^.*@/, '');
    if (!authority) throw new Error('Enter a domain name.');

    const bracketed = /^\[(.+)\](?::\d*)?$/.exec(authority);
    const ipv6 = bracketed?.[1] ?? (authority.split(':').length > 2 ? authority : null);
    const host = authority.replace(/:\d*$/, '').replace(/\.$/, '');

    if (ipv6 || isIpv4(host)) {
        const reverseName = ipv6
            ? ipv6ToReverseName(ipv6)
            : `${host.split('.').reverse().join('.')}.in-addr.arpa`;
        if (!reverseName) throw new Error('That is not a valid IP address.');
        if (type !== 'PTR') throw new Error('That is an IP address. Choose PTR for a reverse lookup.');
        return reverseName;
    }

    const ascii = parseHostname(host);
    const labels = ascii?.split('.') ?? [];
    const isDomain = ascii !== null
        && ascii.length <= 253
        && labels.length >= 2
        && labels.every((label) => LABEL_REGEX.test(label))
        && !/^\d+$/.test(labels[labels.length - 1]);

    if (!isDomain) throw new Error('Enter a valid domain name, for example example.com.');
    return ascii;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isDnsRecord(value: unknown): value is DnsRecord {
    return isRecord(value)
        && typeof value.name === 'string'
        && typeof value.type === 'number'
        && typeof value.TTL === 'number'
        && typeof value.data === 'string';
}

export function parseDnsResponse(data: unknown): DnsResponse | null {
    if (!isRecord(data) || typeof data.Status !== 'number') return null;
    const answer: unknown = data.Answer ?? [];
    if (!Array.isArray(answer) || !answer.every(isDnsRecord)) return null;
    const comment: unknown = data.Comment;
    return {
        Status: data.Status,
        Answer: answer,
        Comment: Array.isArray(comment) ? comment.join(' ') : typeof comment === 'string' ? comment : '',
    };
}

export async function queryDns(name: string, type: DnsRecordType, signal: AbortSignal): Promise<DnsRecord[]> {
    const url = new URL(DOH_URL);
    url.searchParams.set('name', name);
    url.searchParams.set('type', type);

    let response: Response;
    try {
        response = await fetch(url, {
            headers: { Accept: 'application/dns-json' },
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === 'TimeoutError') {
            throw new Error('cloudflare-dns.com did not answer in time. Try again.');
        }
        throw new Error('Could not reach cloudflare-dns.com. Check your connection or content blocker.');
    }

    if (response.status === 429) throw new Error('cloudflare-dns.com is rate limiting you. Wait a moment.');
    if (!response.ok) throw new Error(`DNS query failed with HTTP ${response.status}.`);

    const body: unknown = await response.json().catch(() => null);
    const result = parseDnsResponse(body);
    if (!result) throw new Error('cloudflare-dns.com returned an unexpected response.');

    if (result.Status !== 0) {
        const alias = result.Answer.find((record) => getTypeName(record.type) === 'CNAME');
        const details = [
            getDnsStatusMessage(result.Status),
            alias ? `It is an alias (CNAME) for ${alias.data}` : '',
            result.Comment,
        ];
        throw new Error(details.filter(Boolean).join(' '));
    }

    return result.Answer.map((record) =>
        getTypeName(record.type) === 'TXT' ? { ...record, data: joinTxtChunks(record.data) } : record
    );
}
