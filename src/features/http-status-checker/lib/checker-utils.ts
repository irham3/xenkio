import type { CheckMethod, StatusCheckResult } from '../types';

const CHECK_API = '/api/status-check';
// Longer than the function's own 20 s budget, so its explanation arrives first.
const REQUEST_TIMEOUT_MS = 25_000;

interface ChainHop {
    url: string;
    status: number;
    location: string | null;
    duration: number;
    headers: [string, string][];
}

export interface CheckerReport {
    hops: ChainHop[];
    error: string | null;
}

const HTTP_STATUS_TEXTS: Record<number, string> = {
    100: 'Continue',
    101: 'Switching Protocols',
    102: 'Processing',
    103: 'Early Hints',
    200: 'OK',
    201: 'Created',
    202: 'Accepted',
    203: 'Non-Authoritative Information',
    204: 'No Content',
    205: 'Reset Content',
    206: 'Partial Content',
    207: 'Multi-Status',
    208: 'Already Reported',
    226: 'IM Used',
    300: 'Multiple Choices',
    301: 'Moved Permanently',
    302: 'Found',
    303: 'See Other',
    304: 'Not Modified',
    307: 'Temporary Redirect',
    308: 'Permanent Redirect',
    400: 'Bad Request',
    401: 'Unauthorized',
    402: 'Payment Required',
    403: 'Forbidden',
    404: 'Not Found',
    405: 'Method Not Allowed',
    406: 'Not Acceptable',
    407: 'Proxy Authentication Required',
    408: 'Request Timeout',
    409: 'Conflict',
    410: 'Gone',
    411: 'Length Required',
    412: 'Precondition Failed',
    413: 'Content Too Large',
    414: 'URI Too Long',
    415: 'Unsupported Media Type',
    416: 'Range Not Satisfiable',
    417: 'Expectation Failed',
    418: "I'm a Teapot",
    421: 'Misdirected Request',
    422: 'Unprocessable Content',
    423: 'Locked',
    424: 'Failed Dependency',
    425: 'Too Early',
    426: 'Upgrade Required',
    428: 'Precondition Required',
    429: 'Too Many Requests',
    431: 'Request Header Fields Too Large',
    451: 'Unavailable For Legal Reasons',
    500: 'Internal Server Error',
    501: 'Not Implemented',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout',
    505: 'HTTP Version Not Supported',
    506: 'Variant Also Negotiates',
    507: 'Insufficient Storage',
    508: 'Loop Detected',
    510: 'Not Extended',
    511: 'Network Authentication Required',
};

function getStatusText(code: number, fallback?: string): string {
    return fallback?.trim() || HTTP_STATUS_TEXTS[code] || 'Unknown Status';
}

function getStatusClass(code: number): StatusCheckResult['statusClass'] {
    if (code < 200) return '1xx';
    if (code < 300) return '2xx';
    if (code < 400) return '3xx';
    if (code < 500) return '4xx';
    return '5xx';
}

/** Returns the absolute http(s) URL to check, without its fragment. Throws with a readable reason. */
export function parseTarget(value: string): URL {
    const trimmed = value.trim();
    if (!trimmed) throw new Error('Enter a URL to check.');

    let url: URL;
    try {
        url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    } catch {
        throw new Error('Invalid URL. Enter something like https://example.com.');
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error('Only http:// and https:// URLs can be checked.');
    }
    if (url.username || url.password) {
        throw new Error('Remove the username and password from the URL first.');
    }
    url.hash = '';
    return url;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isStatusCode(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 100 && value <= 599;
}

function isHop(value: unknown): value is ChainHop {
    return (
        isRecord(value) &&
        typeof value.url === 'string' &&
        isStatusCode(value.status) &&
        (value.location === null || typeof value.location === 'string') &&
        typeof value.duration === 'number' &&
        Array.isArray(value.headers) &&
        value.headers.every((pair) => Array.isArray(pair) && typeof pair[0] === 'string' && typeof pair[1] === 'string')
    );
}

/** Validates the reply of the status check function. */
export function parseCheckerResponse(data: unknown): CheckerReport {
    if (!isRecord(data) || !Array.isArray(data.hops) || data.hops.length === 0 || !data.hops.every(isHop)) {
        throw new Error('The checker returned an unexpected response.');
    }
    return { hops: data.hops, error: typeof data.error === 'string' ? data.error : null };
}

function requestSignal(signal: AbortSignal): AbortSignal {
    return AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]);
}

function isTimeout(error: unknown): boolean {
    return error instanceof DOMException && error.name === 'TimeoutError';
}

async function fetchCheckerReport(target: URL, signal: AbortSignal): Promise<CheckerReport> {
    let response: Response;
    try {
        response = await fetch(CHECK_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: target.href }),
            cache: 'no-store',
            credentials: 'omit',
            signal: requestSignal(signal),
        });
    } catch (error) {
        if (isTimeout(error)) throw new Error('The checker did not answer in time. Try again.');
        throw new Error('Could not reach the Xenkio checker. Check your connection or content blocker.');
    }

    const data: unknown = await response.json().catch(() => null);
    if (response.ok) return parseCheckerResponse(data);
    if (isRecord(data) && typeof data.error === 'string') throw new Error(data.error);
    throw new Error(`The checker is not available on this deployment (HTTP ${response.status}).`);
}

async function checkWithServer(target: URL, signal: AbortSignal): Promise<StatusCheckResult> {
    const { hops, error } = await fetchCheckerReport(target, signal);
    const last = hops[hops.length - 1];
    const headers = last.headers.map(([name, value]) => ({ name, value }));

    const warnings = error ? [error] : [];
    if (last.status >= 520 && last.status <= 530) {
        warnings.push(
            'Status 520 to 530 is generated by Cloudflare when it cannot connect to a site. The checker runs on Cloudflare, so the host may be unreachable or misspelled.',
        );
    }

    return {
        url: target.href,
        finalUrl: last.location ?? last.url,
        statusCode: last.status,
        statusText: getStatusText(last.status),
        statusClass: getStatusClass(last.status),
        contentType: headers.find((header) => header.name === 'content-type')?.value ?? null,
        responseTime: hops.reduce((total, hop) => total + hop.duration, 0),
        headers,
        redirects: hops.flatMap((hop) =>
            hop.location ? [{ from: hop.url, to: hop.location, statusCode: hop.status, duration: hop.duration }] : [],
        ),
        warnings,
        checkedVia: 'server',
        headerNote:
            'Headers of the last response the Xenkio checker received. Redirects made by scripts or meta refresh are not followed.',
    };
}

async function checkWithBrowser(target: URL, signal: AbortSignal): Promise<StatusCheckResult> {
    const startedAt = performance.now();
    let response: Response;
    try {
        response = await fetch(target, {
            cache: 'no-store',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: requestSignal(signal),
        });
    } catch (error) {
        if (isTimeout(error)) throw new Error('The site did not answer in time.');
        throw new Error(
            'Your browser gave this page no response. The site may not allow cross-origin reads (CORS), the URL may be plain http:// (blocked from a secure page), or the network, DNS, TLS or a content blocker failed. This does not mean the site is down. Try the Xenkio checker.',
        );
    }

    const responseTime = Math.round(performance.now() - startedAt);
    await response.body?.cancel();
    const headers = Array.from(response.headers, ([name, value]) => ({ name, value }));

    return {
        url: target.href,
        finalUrl: response.url || target.href,
        statusCode: response.status,
        statusText: getStatusText(response.status, response.statusText),
        statusClass: getStatusClass(response.status),
        contentType: response.headers.get('content-type'),
        responseTime,
        headers,
        redirects: [],
        warnings: response.redirected
            ? [
                  'The browser followed at least one redirect. The status shown is the final one; browsers hide the intermediate steps.',
              ]
            : [],
        checkedVia: 'browser',
        headerNote: 'For other sites, browsers reveal only a few basic headers plus those the site explicitly exposes.',
    };
}

export function checkUrlStatus(target: URL, method: CheckMethod, signal: AbortSignal): Promise<StatusCheckResult> {
    return method === 'browser' ? checkWithBrowser(target, signal) : checkWithServer(target, signal);
}
