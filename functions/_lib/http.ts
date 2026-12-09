import type { Env } from './env';

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
    });
}

/** A clear 503 when this deployment lacks the KV binding or secret, instead of a Worker crash. */
export function missingSetup(env: Partial<Env>, needsSecret: boolean): Response | null {
    if (env.LINKS && (!needsSecret || env.TURNSTILE_SECRET)) return null;
    return errorResponse(503, 'The link service is not set up on this deployment.');
}

export function errorResponse(status: number, message: string): Response {
    return json({ error: message }, status);
}

/** Browsers send Origin on cross-site writes; refuse any that is not this site. */
export function isSameOrigin(request: Request): boolean {
    const origin = request.headers.get('Origin');
    return origin === null || origin === new URL(request.url).origin;
}

const MAX_BODY_BYTES = 4096;

/** Reads a small JSON object body; returns null when it is too big, not JSON or not an object. */
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
    const declared = Number(request.headers.get('Content-Length'));
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;

    // Stop reading at the limit, so a body without a Content-Length cannot be read in full first.
    const reader = request.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BODY_BYTES) {
            await reader.cancel();
            return null;
        }
        chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
    }

    try {
        const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
        return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : null;
    } catch {
        return null;
    }
}

export function clientIp(request: Request): string {
    return request.headers.get('CF-Connecting-IP') ?? 'unknown';
}
