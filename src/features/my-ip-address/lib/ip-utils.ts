import type { IpInfo } from '../types';

const REQUEST_TIMEOUT_MS = 8_000;

export function parseOrg(org?: string): { asn: string; isp: string } {
    if (!org) return { asn: '', isp: '' };
    const match = /^(AS\d+)\s*(.*)$/.exec(org);
    return match ? { asn: match[1], isp: match[2] } : { asn: '', isp: org };
}

export function getCountryName(countryCode?: string): string {
    if (!countryCode || !/^[A-Z]{2}$/.test(countryCode)) return countryCode ?? '';
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(countryCode) ?? countryCode;
}

export function formatCoords(loc?: string): string {
    if (!loc) return '';
    const [lat, lng] = loc.split(',');
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng ?? '');
    if (isNaN(latNum) || isNaN(lngNum)) return '';
    const latDir = latNum >= 0 ? 'N' : 'S';
    const lngDir = lngNum >= 0 ? 'E' : 'W';
    return `${Math.abs(latNum).toFixed(4)}°${latDir}, ${Math.abs(lngNum).toFixed(4)}°${lngDir}`;
}

export function isIpAddress(value: unknown): value is string {
    if (typeof value !== 'string') return false;
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(value)) return value.split('.').every((part) => Number(part) <= 255);
    return value.includes(':') && /^[0-9a-f:.]{2,45}$/i.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function text(value: unknown): string | undefined {
    return typeof value === 'string' && value ? value : undefined;
}

export function parseIpinfo(data: unknown): IpInfo | null {
    if (!isRecord(data) || !isIpAddress(data.ip)) return null;
    return {
        ip: data.ip,
        source: 'ipinfo.io',
        hostname: text(data.hostname),
        city: text(data.city),
        region: text(data.region),
        country: text(data.country),
        loc: text(data.loc),
        org: text(data.org),
        postal: text(data.postal),
        timezone: text(data.timezone),
    };
}

export function parseIpwho(data: unknown): IpInfo | null {
    if (!isRecord(data) || data.success !== true || !isIpAddress(data.ip)) return null;
    const connection = isRecord(data.connection) ? data.connection : {};
    const timezone = isRecord(data.timezone) ? data.timezone : {};
    const asn = typeof connection.asn === 'number' ? `AS${connection.asn}` : '';
    const isp = text(connection.isp) ?? text(connection.org) ?? '';
    const hasCoords = typeof data.latitude === 'number' && typeof data.longitude === 'number';
    return {
        ip: data.ip,
        source: 'ipwho.is',
        city: text(data.city),
        region: text(data.region),
        country: text(data.country_code),
        loc: hasCoords ? `${data.latitude},${data.longitude}` : undefined,
        org: text(`${asn} ${isp}`.trim()),
        postal: text(data.postal),
        timezone: text(timezone.id),
    };
}

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
    const response = await fetch(url, {
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
}

/** Details from ipinfo.io, falling back to ipwho.is on failure, rate limit or bad data. */
export async function lookupIpInfo(signal: AbortSignal): Promise<IpInfo> {
    const providers = [
        { url: 'https://ipinfo.io/json', parse: parseIpinfo },
        { url: 'https://ipwho.is/', parse: parseIpwho },
    ];

    for (const { url, parse } of providers) {
        try {
            const info = parse(await fetchJson(url, signal));
            if (info) return info;
        } catch {
            signal.throwIfAborted();
        }
    }
    throw new Error(
        'ipinfo.io and ipwho.is could not be reached or are rate limiting you. A content blocker can also cause this.',
    );
}

/** Address seen over one protocol, or null when the connection cannot use it. */
export async function lookupAddress(
    host: 'api.ipify.org' | 'api6.ipify.org',
    signal: AbortSignal,
): Promise<string | null> {
    try {
        const data = await fetchJson(`https://${host}/?format=json`, signal);
        return isRecord(data) && isIpAddress(data.ip) ? data.ip : null;
    } catch {
        return null;
    }
}
