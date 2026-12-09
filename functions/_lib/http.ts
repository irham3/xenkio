export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
    });
}

export function errorResponse(status: number, message: string): Response {
    return json({ error: message }, status);
}

/** Browsers send Origin on cross-site writes; refuse any that is not this site. */
export function isSameOrigin(request: Request): boolean {
    const origin = request.headers.get('Origin');
    return origin === null || origin === new URL(request.url).origin;
}

const MAX_BODY_CHARS = 4096;

/** Reads a small JSON object body; returns null when it is too big, not JSON or not an object. */
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return null;
    try {
        const parsed: unknown = JSON.parse(text);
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
