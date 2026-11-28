// Tools that contact a third party or a peer to do their job. Everything else runs on the device.
const NETWORK_TOOLS = new Set([
    'dns-lookup',
    'font-pairing',
    'http-status-checker',
    'link-shortener',
    'my-ip-address',
    'p2p-share',
    'speed-test',
]);

export function usesNetwork(slug: string): boolean {
    return NETWORK_TOOLS.has(slug);
}
