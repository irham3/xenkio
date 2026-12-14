/**
 * Browsers withhold some APIs from pages opened over plain HTTP on any host but localhost, which is
 * how a self-hosted copy is often first opened. The ones with a safe substitute are filled in here.
 */

/** A version 4 UUID from getRandomValues, which every page has. */
function randomUUID(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Copies through a hidden selection, the way browsers allowed before the Clipboard API. */
async function writeText(text: string): Promise<void> {
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const area = document.createElement('textarea');
    area.value = text;
    area.readOnly = true;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    // Inside an open dialog, or its focus trap takes the selection back.
    (focused?.closest('[role="dialog"]') ?? document.body).appendChild(area);
    area.select();
    const copied = document.execCommand('copy');
    area.remove();
    focused?.focus();
    if (!copied) throw new Error('This browser did not allow copying.');
}

export function fillInsecureContextGaps(): void {
    if (typeof crypto.randomUUID !== 'function') {
        Object.defineProperty(crypto, 'randomUUID', { value: randomUUID, configurable: true });
    }
    if (typeof navigator !== 'undefined' && !navigator.clipboard) {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    }
}
