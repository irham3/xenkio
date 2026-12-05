import type { CheckMethod, HttpHeader, RedirectHop, StatusCheckResult } from '../types';

const REDIRECT_CHECK_API = 'https://www.redirectcheck.org/api/check';
const HEADER_CHECK_API = 'https://api.hackertarget.com/httpheaders/';
const REQUEST_TIMEOUT_MS = 20_000;

interface HeaderBlock {
    statusCode: number;
    headers: HttpHeader[];
}

interface HeaderLookup {
    block: HeaderBlock | null;
    note: string | null;
}

export interface CheckerReport {
    finalUrl: string;
    statusCode: number;
    contentType: string | null;
    server: string | null;
    xRobotsTag: string | null;
    redirects: RedirectHop[];
    warnings: string[];
    duration: number | null;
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

function optionalString(value: unknown): string | null {
    return typeof value === 'string' && value ? value : null;
}

function optionalNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.round(value)) : null;
}

function isStatusCode(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 100 && value <= 599;
}

function parseHop(value: unknown): RedirectHop[] {
    if (!isRecord(value) || typeof value.from !== 'string') return [];
    return [
        {
            from: value.from,
            to: optionalString(value.to),
            statusCode: isStatusCode(value.status_code) ? value.status_code : null,
            type: optionalString(value.type) ?? 'http',
            duration: optionalNumber(value.duration),
        },
    ];
}

/** Validates a redirectcheck.org reply. Fetch failures arrive as HTTP 200 with `error: true`. */
export function parseCheckerResponse(data: unknown): CheckerReport {
    const unexpected = 'redirectcheck.org returned an unexpected response.';
    if (!isRecord(data)) throw new Error(unexpected);

    if (data.error) {
        const detail = optionalString(data.error_message) ?? optionalString(data.error_type);
        throw new Error(`redirectcheck.org could not check this URL${detail ? `: ${detail}` : '.'}`);
    }

    const final = data.final_result;
    if (!isRecord(final) || !isStatusCode(final.status_code)) throw new Error(unexpected);

    const warnings: unknown[] = Array.isArray(data.warnings) ? data.warnings : [];

    return {
        finalUrl: optionalString(final.final_url) ?? '',
        statusCode: final.status_code,
        contentType: optionalString(final.content_type),
        server: optionalString(final.server),
        xRobotsTag: optionalString(final.x_robots_tag),
        redirects: Array.isArray(data.redirects) ? data.redirects.flatMap(parseHop) : [],
        warnings: warnings.filter((warning): warning is string => typeof warning === 'string'),
        duration: optionalNumber(data.total_duration),
    };
}

/** Parses the raw header text of hackertarget.com, one block per redirect hop. */
export function parseHeaderBlocks(raw: string): HeaderBlock[] {
    return raw
        .replace(/\r\n/g, '\n')
        .trim()
        .split(/\n\s*\n(?=HTTP\/\d(?:\.\d)?\s+\d{3})/i)
        .flatMap((block) => {
            const [statusLine, ...headerLines] = block.trim().split('\n');
            const match = /^HTTP\/\d(?:\.\d)?\s+(\d{3})/i.exec(statusLine);
            if (!match) return [];

            const headers = headerLines.flatMap((line) => {
                const separator = line.indexOf(':');
                if (separator <= 0) return [];
                const name = line.slice(0, separator).trim();
                const value = line.slice(separator + 1).trim();
                return name && value ? [{ name, value }] : [];
            });

            return [{ statusCode: Number(match[1]), headers }];
        });
}

function requestSignal(signal: AbortSignal): AbortSignal {
    return AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]);
}

function isTimeout(error: unknown): boolean {
    return error instanceof DOMException && error.name === 'TimeoutError';
}

async function fetchFinalHeaders(target: URL, signal: AbortSignal): Promise<HeaderLookup> {
    // Query strings can carry tokens, so they are not shared with a second service.
    if (target.search) {
        return { block: null, note: 'URLs with a query string are not sent to hackertarget.com.' };
    }

    const apiUrl = new URL(HEADER_CHECK_API);
    apiUrl.searchParams.set('q', target.href);

    try {
        const response = await fetch(apiUrl, {
            cache: 'no-store',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: requestSignal(signal),
        });
        const block = response.ok ? parseHeaderBlocks(await response.text()).at(-1) : undefined;
        if (block) return { block, note: null };
    } catch {
        // Reported through the note below; the status check itself still stands.
    }
    return {
        block: null,
        note: 'hackertarget.com did not return headers (it may be unreachable or over its free daily limit).',
    };
}

async function fetchCheckerReport(target: URL, signal: AbortSignal): Promise<CheckerReport> {
    let response: Response;
    try {
        response = await fetch(REDIRECT_CHECK_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: target.href, method: 'GET', followMetaRefresh: true }),
            cache: 'no-store',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: requestSignal(signal),
        });
    } catch (error) {
        if (isTimeout(error)) throw new Error('redirectcheck.org did not answer in time. Try again.');
        throw new Error('Could not reach redirectcheck.org. Check your connection or content blocker.');
    }

    if (response.status === 429) throw new Error('redirectcheck.org is rate limiting you. Wait a moment.');
    if (!response.ok) throw new Error(`redirectcheck.org returned HTTP ${response.status}.`);

    const data: unknown = await response.json().catch(() => null);
    return parseCheckerResponse(data);
}

async function checkWithPublicChecker(target: URL, signal: AbortSignal): Promise<StatusCheckResult> {
    const [report, lookup] = await Promise.all([fetchCheckerReport(target, signal), fetchFinalHeaders(target, signal)]);

    const { block } = lookup;
    const summary = [
        { name: 'Content-Type', value: report.contentType },
        { name: 'Server', value: report.server },
        { name: 'X-Robots-Tag', value: report.xRobotsTag },
    ].flatMap(({ name, value }) => (value ? [{ name, value }] : []));

    let headerNote = `${lookup.note} Showing the few headers redirectcheck.org reported.`;
    if (block) {
        headerNote = 'Headers come from a separate request made by hackertarget.com.';
        if (block.statusCode !== report.statusCode) {
            headerNote += ` That request received status ${block.statusCode}, so these headers belong to a different response.`;
        }
    }

    const warnings = [...report.warnings];
    if (report.statusCode >= 520 && report.statusCode <= 530) {
        warnings.push(
            'Status 520 to 530 is generated by Cloudflare when it cannot connect to a site. The checker runs on Cloudflare, so the host may be unreachable or misspelled.',
        );
    }

    return {
        url: target.href,
        finalUrl: report.finalUrl || target.href,
        statusCode: report.statusCode,
        statusText: getStatusText(report.statusCode),
        statusClass: getStatusClass(report.statusCode),
        contentType: report.contentType,
        responseTime: report.duration,
        headers: block ? block.headers : summary,
        redirects: report.redirects,
        warnings,
        checkedVia: 'public',
        headerNote,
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
            'Your browser gave this page no response. The site may not allow cross-origin reads (CORS), the URL may be plain http:// (blocked from a secure page), or the network, DNS, TLS or a content blocker failed. This does not mean the site is down. Try the public checker.',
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
    return method === 'browser' ? checkWithBrowser(target, signal) : checkWithPublicChecker(target, signal);
}
