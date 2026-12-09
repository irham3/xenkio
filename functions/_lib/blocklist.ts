/** Hosts that must never be shortened. Add one lowercase hostname per line; subdomains are covered. */
const BLOCKED_HOSTS: readonly string[] = [];

export function isBlockedHost(hostname: string): boolean {
    const host = hostname.toLowerCase();
    return BLOCKED_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
}
