const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean> {
    const body = new FormData();
    body.set('secret', secret);
    body.set('response', token);
    if (ip !== 'unknown') body.set('remoteip', ip);
    try {
        const response = await fetch(VERIFY_URL, { method: 'POST', body });
        if (!response.ok) return false;
        const result: unknown = await response.json();
        return typeof result === 'object' && result !== null && (result as { success?: unknown }).success === true;
    } catch {
        return false;
    }
}
