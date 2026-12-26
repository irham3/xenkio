import { REPO_URL, SPONSOR_URL } from '@/data/site';
import { track } from './analytics';
import { describeFiles } from './analytics-props';
import { announceResult } from './star-invite';

/** The extension alone: the rest of a download name can be the visitor's own file name. */
function extensionOf(anchor: HTMLAnchorElement): string {
    const match = /\.([a-z0-9]{1,8})$/i.exec(anchor.download);
    return match ? match[1].toLowerCase() : 'none';
}

function trackDownload(anchor: HTMLAnchorElement): void {
    if (!anchor.hasAttribute('download')) return;
    track('file_downloaded', { extension: extensionOf(anchor) });
    announceResult();
}

/** Only the project's own two addresses are reported, never where any other link leads. */
function trackProjectLink(anchor: HTMLAnchorElement): void {
    const placement =
        anchor.dataset.placement ?? anchor.closest('dialog, header, footer, main')?.tagName.toLowerCase() ?? 'other';
    if (anchor.href.startsWith(SPONSOR_URL)) track('sponsor_link_clicked', { placement });
    else if (anchor.href.startsWith(REPO_URL)) track('github_link_clicked', { placement });
}

function trackFiles(files: FileList | null | undefined, method: string): void {
    if (files?.length) track('file_added', { method, ...describeFiles([...files]) });
}

/** Tools save results through a detached `<a download>` whose click never reaches the document. */
function watchDetachedDownloads(): () => void {
    const original = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
        if (!this.isConnected) trackDownload(this);
        original.call(this);
    };
    return () => {
        HTMLAnchorElement.prototype.click = original;
    };
}

/** Script copies fire no `copy` event. Only the fact and the kind are sent, never what was copied. */
function watchClipboard(): () => void {
    // Missing on plain HTTP.
    if (typeof Clipboard === 'undefined') return () => undefined;
    const { writeText, write } = Clipboard.prototype;
    Clipboard.prototype.writeText = async function (this: Clipboard, text: string) {
        await writeText.call(this, text);
        track('result_copied', { kind: 'text' });
        announceResult();
    };
    Clipboard.prototype.write = async function (this: Clipboard, items: ClipboardItems) {
        await write.call(this, items);
        track('result_copied', { kind: items[0]?.types[0]?.split('/')[0] ?? 'unknown' });
        announceResult();
    };
    return () => {
        Object.assign(Clipboard.prototype, { writeText, write });
    };
}

/** Listens for what every tool does the same way, so no tool needs its own tracking code. */
export function watchPage(): () => void {
    const stopDownloads = watchDetachedDownloads();
    const stopClipboard = watchClipboard();
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };

    document.addEventListener(
        'click',
        (event) => {
            const anchor = event.target instanceof Element ? event.target.closest('a') : null;
            if (!anchor) return;
            trackDownload(anchor);
            trackProjectLink(anchor);
        },
        options,
    );
    document.addEventListener(
        'change',
        (event) => {
            if (!(event.target instanceof HTMLInputElement) || event.target.type !== 'file') return;
            // A file carried over from another page arrives as a scripted change.
            trackFiles(event.target.files, event.isTrusted ? 'picker' : 'handoff');
        },
        options,
    );
    document.addEventListener('drop', (event) => trackFiles(event.dataTransfer?.files, 'drop'), options);
    document.addEventListener('paste', (event) => trackFiles(event.clipboardData?.files, 'paste'), options);
    window.addEventListener('appinstalled', () => track('app_installed'), options);

    return () => {
        controller.abort();
        stopClipboard();
        stopDownloads();
    };
}
