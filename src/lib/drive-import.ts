// Download-only import of a publicly shared Google Drive file. The browser sends GET requests (a file id and
// the public API key) and receives bytes. Nothing from the user's device is ever sent to Drive.

const API_BASE = 'https://www.googleapis.com/drive/v3/files';
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY ?? '';
const GOOGLE_NATIVE_PREFIX = 'application/vnd.google-apps.';
const ID_PATTERN = /^[\w-]{10,}$/;
const KEY_PATTERN = /^[\w-]{1,64}$/;

/** False when no API key is configured; the UI then hides the link field. */
export const DRIVE_IMPORT_ENABLED = API_KEY.length > 0;

export interface DriveLink {
    id: string;
    /** Older shared links carry a resource key that Drive wants as a header. */
    resourceKey?: string;
}

export type DriveLinkProblem = 'empty' | 'not-drive' | 'folder' | 'google-doc' | 'no-id';

export type DriveImportCode =
    | 'not-found'
    | 'not-public'
    | 'download-disabled'
    | 'quota'
    | 'too-large'
    | 'google-doc'
    | 'network'
    | 'cancelled'
    | 'failed';

const PROBLEM_MESSAGES: Record<DriveLinkProblem, string> = {
    empty: 'Paste a Google Drive link first.',
    'not-drive': 'That is not a Google Drive link.',
    folder: 'That link points to a folder. Open the file and copy its own link.',
    'google-doc':
        'Google Docs, Sheets and Slides cannot be downloaded as they are. Export the file to PDF or Office first.',
    'no-id': 'Could not find a file in that link.',
};

export function describeLinkProblem(problem: DriveLinkProblem): string {
    return PROBLEM_MESSAGES[problem];
}

export class DriveImportError extends Error {
    constructor(
        readonly code: DriveImportCode,
        message: string,
    ) {
        super(message);
        this.name = 'DriveImportError';
    }
}

export function isCancelledImport(err: unknown): boolean {
    return err instanceof DriveImportError && err.code === 'cancelled';
}

export type ParsedDriveLink = { ok: true; link: DriveLink } | { ok: false; problem: DriveLinkProblem };

/** Understands /file/d/ID/view, /open?id=, /uc?id= and drive.usercontent.google.com/download?id= links. */
export function parseDriveLink(input: string): ParsedDriveLink {
    const text = input.trim();
    if (!text) return { ok: false, problem: 'empty' };

    let url: URL;
    try {
        url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
        return { ok: false, problem: 'not-drive' };
    }

    const host = url.hostname.toLowerCase();
    if (host === 'docs.google.com') return { ok: false, problem: 'google-doc' };
    if (host !== 'drive.google.com' && host !== 'drive.usercontent.google.com') {
        return { ok: false, problem: 'not-drive' };
    }
    if (/\/folders\//.test(url.pathname)) return { ok: false, problem: 'folder' };

    const fromPath = url.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([\w-]+)/)?.[1];
    const id = fromPath ?? url.searchParams.get('id') ?? '';
    if (!ID_PATTERN.test(id)) return { ok: false, problem: 'no-id' };

    const rawKey = url.searchParams.get('resourcekey') ?? '';
    const resourceKey = KEY_PATTERN.test(rawKey) ? rawKey : undefined;
    return { ok: true, link: { id, resourceKey } };
}

interface DriveErrorBody {
    error?: { errors?: { reason?: string }[] };
}

async function failureFor(response: Response): Promise<DriveImportError> {
    const body = (await response.json().catch(() => ({}))) as DriveErrorBody;
    const reason = body.error?.errors?.[0]?.reason ?? '';

    if (reason === 'cannotDownloadFile')
        return new DriveImportError('download-disabled', 'The owner turned off downloading for this file.');
    if (/quota|rateLimit/i.test(reason))
        return new DriveImportError('quota', 'Google is limiting downloads of this file right now. Try again later.');
    // Drive answers 404 for files an anonymous caller may not see
    if (response.status === 404)
        return new DriveImportError(
            'not-found',
            'File not found. Check that the link is correct and shared with "Anyone with the link".',
        );
    if (response.status === 401 || response.status === 403)
        return new DriveImportError(
            'not-public',
            'This file is not shared publicly. Set it to "Anyone with the link" and try again.',
        );
    return new DriveImportError('failed', 'Google Drive could not provide this file. Try again.');
}

export interface DriveFetchOptions {
    /** Largest file to accept, in bytes. No limit when left out. */
    maxBytes?: number;
    signal?: AbortSignal;
    onProgress?: (loaded: number, total: number | null) => void;
}

interface DriveMeta {
    name?: string;
    size?: string;
    mimeType?: string;
}

/** A Drive file that has been looked up but not downloaded. */
export interface DriveRemote {
    link: DriveLink;
    name: string;
    /** Bytes */
    size: number;
    mimeType: string;
}

function mediaUrl(link: DriveLink): string {
    return `${API_BASE}/${encodeURIComponent(link.id)}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(API_KEY)}`;
}

async function request(url: string, link: DriveLink, signal?: AbortSignal, range?: string): Promise<Response> {
    const headers = new Headers();
    if (link.resourceKey) headers.set('X-Goog-Drive-Resource-Keys', `${link.id}/${link.resourceKey}`);
    if (range) headers.set('Range', range);
    try {
        const response = await fetch(url, { method: 'GET', headers, signal });
        if (!response.ok) throw await failureFor(response);
        return response;
    } catch (err) {
        if (err instanceof DriveImportError) throw err;
        if (err instanceof DOMException && err.name === 'AbortError')
            throw new DriveImportError('cancelled', 'Import cancelled.');
        throw new DriveImportError('network', 'Could not reach Google Drive. Check your connection and try again.');
    }
}

/**
 * Google answers a refused download (usually the per-file download limit) without CORS headers, so the browser
 * reports it as a network failure. The file lookup already worked at this point, so say what is likely going on.
 */
async function requestMedia(remote: DriveLink, signal?: AbortSignal, range?: string): Promise<Response> {
    try {
        return await request(mediaUrl(remote), remote, signal, range);
    } catch (err) {
        if (err instanceof DriveImportError && err.code === 'network')
            throw new DriveImportError(
                'quota',
                'Google refused the download. It limits busy files, and blocks a network for a few hours after many requests. Try again later or from another network.',
            );
        throw err;
    }
}

const tooLarge = (maxBytes: number) =>
    new DriveImportError(
        'too-large',
        `This file is over the ${Math.round(maxBytes / 1024 / 1024)} MB limit for this tool.`,
    );

async function fetchMeta(link: DriveLink, signal?: AbortSignal): Promise<DriveMeta> {
    const url = `${API_BASE}/${encodeURIComponent(link.id)}?fields=name,size,mimeType&supportsAllDrives=true&key=${encodeURIComponent(API_KEY)}`;
    const meta = (await (await request(url, link, signal)).json()) as DriveMeta;
    if (meta.mimeType?.startsWith(GOOGLE_NATIVE_PREFIX))
        throw new DriveImportError('google-doc', PROBLEM_MESSAGES['google-doc']);
    return meta;
}

/** Looks the file up (name and size) without downloading it. */
export async function inspectDriveFile(
    link: DriveLink,
    { maxBytes, signal }: Pick<DriveFetchOptions, 'maxBytes' | 'signal'> = {},
): Promise<DriveRemote> {
    const meta = await fetchMeta(link, signal);
    const size = Number(meta.size);
    if (!Number.isFinite(size) || size <= 0)
        throw new DriveImportError('failed', 'Google Drive did not report a size for this file.');
    if (maxBytes !== undefined && size > maxBytes) throw tooLarge(maxBytes);
    return { link, name: meta.name ?? 'drive-file', size, mimeType: meta.mimeType ?? '' };
}

/** Streams bytes [start, end) of a file. Drive serves ranges, so nothing else is downloaded. */
export async function readDriveRange(
    remote: DriveRemote,
    start: number,
    end: number,
    signal?: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
    const response = await requestMedia(remote.link, signal, `bytes=${start}-${end - 1}`);
    if (response.status !== 206 || !response.body) {
        void response.body?.cancel().catch(() => undefined);
        throw new DriveImportError('failed', 'Google Drive did not return the requested part of the file.');
    }
    return response.body;
}

/** Downloads the whole file into memory as a File. Rejects with DriveImportError carrying a user-facing message. */
export async function fetchDriveFile(
    link: DriveLink,
    { maxBytes, signal, onProgress }: DriveFetchOptions = {},
): Promise<File> {
    const meta = await fetchMeta(link, signal);
    const total = meta.size ? Number(meta.size) : null;
    if (maxBytes !== undefined && total !== null && total > maxBytes) throw tooLarge(maxBytes);

    const media = await requestMedia(link, signal);
    if (!media.body) throw new DriveImportError('failed', 'Google Drive returned an empty response.');

    const reader = media.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let loaded = 0;
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            loaded += value.byteLength;
            if (maxBytes !== undefined && loaded > maxBytes) throw tooLarge(maxBytes);
            chunks.push(value as Uint8Array<ArrayBuffer>);
            onProgress?.(loaded, total);
        }
    } catch (err) {
        void reader.cancel().catch(() => undefined);
        if (err instanceof DriveImportError) throw err;
        if (err instanceof DOMException && err.name === 'AbortError')
            throw new DriveImportError('cancelled', 'Import cancelled.');
        throw new DriveImportError('network', 'The download was interrupted. Try again.');
    }

    return new File(chunks, meta.name ?? 'drive-file', { type: meta.mimeType ?? '' });
}
