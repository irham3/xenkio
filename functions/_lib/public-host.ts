/** Decides whether the status checker may contact a URL. Guards against server-side request forgery. */

const RESOLVER = 'https://cloudflare-dns.com/dns-query';
const ALLOWED_PORTS = new Set(['', '80', '443', '8080', '8443']);
const PRIVATE_SUFFIXES = ['localhost', 'local', 'internal', 'lan', 'home.arpa', 'onion'];

// [first address, prefix length] of every IPv4 range that is not a public unicast host.
const BLOCKED_IPV4: ReadonlyArray<readonly [string, number]> = [
    ['0.0.0.0', 8],
    ['10.0.0.0', 8],
    ['100.64.0.0', 10],
    ['127.0.0.0', 8],
    ['169.254.0.0', 16],
    ['172.16.0.0', 12],
    ['192.0.0.0', 24],
    ['192.0.2.0', 24],
    ['192.88.99.0', 24],
    ['192.168.0.0', 16],
    ['198.18.0.0', 15],
    ['198.51.100.0', 24],
    ['203.0.113.0', 24],
    ['224.0.0.0', 3],
];

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function ipv4Number(address: string): number | null {
    const parts = IPV4.exec(address)?.slice(1).map(Number);
    if (!parts || parts.some((part) => part > 255)) return null;
    return parts.reduce((total, part) => total * 256 + part, 0);
}

function isPublicIpv4(address: number): boolean {
    return BLOCKED_IPV4.every(([base, prefix]) => {
        const size = 2 ** (32 - prefix);
        return Math.floor(address / size) !== Math.floor((ipv4Number(base) ?? 0) / size);
    });
}

/** Only global unicast (2000::/3) passes, minus the tunnel and documentation ranges inside it. */
function isPublicIpv6(address: string): boolean {
    let canonical: string;
    try {
        canonical = new URL(`http://[${address}]`).hostname.slice(1, -1);
    } catch {
        return false;
    }
    const [first = 0, second = 0] = canonical.split(':', 2).map((group) => parseInt(group || '0', 16));
    if (first < 0x2000 || first > 0x3fff) return false;
    if (first === 0x2002 || first === 0x3fff) return false;
    return !(first === 0x2001 && (second < 0x200 || second === 0xdb8));
}

export function isPublicAddress(address: string): boolean {
    if (address.includes(':')) return isPublicIpv6(address);
    const value = ipv4Number(address);
    return value !== null && isPublicIpv4(value);
}

async function resolve(hostname: string, type: 'A' | 'AAAA', signal: AbortSignal): Promise<string[]> {
    const query = new URL(RESOLVER);
    query.searchParams.set('name', hostname);
    query.searchParams.set('type', type);
    const response = await fetch(query, { headers: { Accept: 'application/dns-json' }, signal });
    if (!response.ok) throw new Error('DNS lookup failed');
    const body = (await response.json()) as { Answer?: { type: number; data: string }[] };
    const recordType = type === 'A' ? 1 : 28;
    return (body.Answer ?? []).filter((answer) => answer.type === recordType).map((answer) => answer.data);
}

/**
 * Returns why the URL may not be requested, or null when it is fine. Every address the name resolves to
 * must be public. Cloudflare's own egress cannot reach private networks either, which covers a name that
 * changes its answer between this lookup and the request.
 */
export async function targetProblem(url: URL, signal: AbortSignal): Promise<string | null> {
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'Only http and https URLs can be checked.';
    if (url.username || url.password) return 'URLs with a username or password cannot be checked.';
    if (!ALLOWED_PORTS.has(url.port)) return 'Only ports 80, 443, 8080 and 8443 can be checked.';

    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    const blocked = 'That address is private or reserved, so it cannot be checked.';
    if (host.startsWith('[')) return isPublicIpv6(host.slice(1, -1)) ? null : blocked;
    if (IPV4.test(host)) return isPublicAddress(host) ? null : blocked;
    if (!host.includes('.') || PRIVATE_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))) {
        return blocked;
    }

    const addresses = (await Promise.all([resolve(host, 'A', signal), resolve(host, 'AAAA', signal)])).flat();
    if (addresses.length === 0) return 'That host name does not resolve to an address.';
    return addresses.every(isPublicAddress) ? null : blocked;
}
