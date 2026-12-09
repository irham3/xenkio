const REQUEST_TIMEOUT_MS = 15_000;
const OFFLINE_MESSAGE = "Could not reach Xenkio's server. This tool needs an internet connection.";

export interface CreatedLink {
    alias: string;
    shortUrl: string;
    manageToken: string;
}

export interface RemoteLink {
    alias: string;
    url: string;
}

async function send(path: string, init: RequestInit, signal?: AbortSignal): Promise<unknown> {
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    let response: Response;
    try {
        response = await fetch(path, {
            ...init,
            credentials: 'omit',
            signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === 'TimeoutError') {
            throw new Error('The server did not answer in time. Try again.');
        }
        throw new Error(OFFLINE_MESSAGE);
    }

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
        const message =
            typeof data === 'object' && data !== null && typeof (data as { error?: unknown }).error === 'string'
                ? (data as { error: string }).error
                : `The server answered HTTP ${response.status}.`;
        throw new Error(message);
    }
    return data;
}

function asString(value: unknown, field: string): string {
    if (typeof value !== 'object' || value === null) throw new Error('Unexpected answer from the server.');
    const found = (value as Record<string, unknown>)[field];
    if (typeof found !== 'string') throw new Error('Unexpected answer from the server.');
    return found;
}

function bearer(token: string): HeadersInit {
    return { Authorization: `Bearer ${token}` };
}

const itemPath = (alias: string) => `/api/links/${encodeURIComponent(alias)}`;

export async function createLink(
    url: string,
    alias: string,
    turnstile: string,
    signal: AbortSignal,
): Promise<CreatedLink> {
    const data = await send(
        '/api/links',
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, alias: alias || undefined, turnstile }),
        },
        signal,
    );
    return {
        alias: asString(data, 'alias'),
        shortUrl: asString(data, 'shortUrl'),
        manageToken: asString(data, 'manageToken'),
    };
}

export async function fetchLink(alias: string, token: string): Promise<RemoteLink> {
    const data = await send(itemPath(alias), { method: 'GET', headers: bearer(token) });
    return { alias: asString(data, 'alias'), url: asString(data, 'url') };
}

export async function updateLink(alias: string, token: string, url: string): Promise<void> {
    await send(itemPath(alias), {
        method: 'PATCH',
        headers: { ...bearer(token), 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
    });
}

export async function deleteLink(alias: string, token: string): Promise<void> {
    await send(itemPath(alias), { method: 'DELETE', headers: bearer(token) });
}
