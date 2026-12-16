// Tools that contact a third party or a peer to do their job. Everything else runs on the device.
const NETWORK_TOOLS = new Set([
    'dns-lookup',
    'font-pairing',
    'http-status-checker',
    'link-shortener',
    'my-ip-address',
    'p2p-share',
    'speed-test',
    'video-telemetry-map',
]);

export function usesNetwork(slug: string): boolean {
    return NETWORK_TOOLS.has(slug);
}

// Local tools where one optional mode may leave the device, so the readout cannot promise otherwise.
const READOUT_NOTES: Record<string, string> = {
    'video-telemetry-map': 'Your video stays on this device · map tiles come from OpenStreetMap or Esri',
    'text-to-speech': 'Browser voices may be online · Kokoro voices run on your device',
    'http-status-checker': 'Your URL goes to Xenkio’s own server, which requests it for you',
    'link-shortener': 'Stores your URL on Xenkio’s server so the link can redirect',
};

export function readoutNote(slug: string): string | undefined {
    return READOUT_NOTES[slug];
}
