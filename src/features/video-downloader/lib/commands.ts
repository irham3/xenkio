export type System = 'mac' | 'windows';
export type Mode = 'video' | 'audio';
export type Quality = 'best' | '1080' | '720' | '480';

export interface CommandRequest {
    system: System;
    mode: Mode;
    quality: Quality;
    /** One address per line. */
    links: string;
    /** Read the browser's saved login, which Instagram often asks for. */
    login: boolean;
    browser: string;
}

export const BROWSERS = ['chrome', 'firefox', 'safari', 'edge', 'brave'] as const;

const PLATFORMS: [string, string][] = [
    ['youtube.com', 'YouTube'],
    ['youtu.be', 'YouTube'],
    ['instagram.com', 'Instagram'],
    ['tiktok.com', 'TikTok'],
];

export interface ParsedLinks {
    urls: { url: string; platform: string }[];
    rejected: string[];
}

/** Keeps only http(s) addresses on the three supported sites; anything else is reported back. */
export function parseLinks(text: string): ParsedLinks {
    const result: ParsedLinks = { urls: [], rejected: [] };
    for (const line of text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)) {
        let url: URL | undefined;
        try {
            url = new URL(line);
        } catch {
            /* reported below */
        }
        const host = url?.hostname.toLowerCase();
        const platform = PLATFORMS.find(([domain]) => host === domain || host?.endsWith(`.${domain}`))?.[1];
        if (url && /^https?:$/.test(url.protocol) && platform) result.urls.push({ url: url.href, platform });
        else result.rejected.push(line);
    }
    return result;
}

const shellQuote = (text: string) => "'" + text.split("'").join("'\\''") + "'";

// PowerShell also closes a single-quoted string on typographic quotes.
const powerShellQuote = (text: string) => `'${text.replace(/['‘’‚‛]/g, '$&$&')}'`;

function formatArgs({ mode, quality }: Pick<CommandRequest, 'mode' | 'quality'>): string[] {
    if (mode === 'audio') return ['-x', '--audio-format', 'mp3'];
    const cap = quality === 'best' ? '' : `[height<=${quality}]`;
    return ['-f', `bv*${cap}+ba/b${cap}`, '--merge-output-format', 'mp4'];
}

export function buildCommand(request: CommandRequest): string {
    const { urls } = parseLinks(request.links);
    if (!urls.length) return '';
    const quote = request.system === 'mac' ? shellQuote : powerShellQuote;
    const browser = (BROWSERS as readonly string[]).includes(request.browser) ? request.browser : 'chrome';
    const args = ['yt-dlp', ...formatArgs(request), '--no-playlist'];
    if (request.login) args.push('--cookies-from-browser', browser);
    // "--" keeps an address from being read as an option.
    return [...args.map((a) => (/^[\w.=-]+$/.test(a) ? a : quote(a))), '--', ...urls.map((u) => quote(u.url))].join(
        ' ',
    );
}

export const INSTALL: Record<System, string> = {
    mac: 'brew install yt-dlp ffmpeg',
    windows: 'winget install yt-dlp.yt-dlp Gyan.FFmpeg',
};
