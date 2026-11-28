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

// Local tools where one optional mode may leave the device, so the readout cannot promise otherwise.
const READOUT_NOTES: Record<string, string> = {
    'speech-to-text': 'Transcribes on this device · live dictation uses your browser’s speech service',
    'text-to-speech': 'Uses your browser’s voices · some voices may be online',
};

export function readoutNote(slug: string): string | undefined {
    return READOUT_NOTES[slug];
}
